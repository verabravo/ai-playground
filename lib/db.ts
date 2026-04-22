import Database from "better-sqlite3";
import path from "node:path";

let _db: Database.Database | null = null;

function getDb(): Database.Database {
  if (_db) return _db;
  const dbPath = path.join(process.cwd(), "playground.db");
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project TEXT NOT NULL DEFAULT 'default',
      created_at TEXT NOT NULL,
      system_prompt TEXT,
      user_prompt TEXT NOT NULL,
      temperature REAL,
      max_tokens INTEGER
    );

    CREATE TABLE IF NOT EXISTS run_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
      model_id TEXT NOT NULL,
      model_name TEXT NOT NULL,
      response TEXT,
      input_tokens INTEGER,
      output_tokens INTEGER,
      cache_read_tokens INTEGER,
      cache_creation_tokens INTEGER,
      cost_usd REAL,
      latency_ms INTEGER,
      error TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_runs_project ON runs(project);
    CREATE INDEX IF NOT EXISTS idx_runs_created_at ON runs(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_run_results_run_id ON run_results(run_id);
  `);

  _db = db;
  return db;
}

export type RunResultInput = {
  modelId: string;
  modelName: string;
  response: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  cacheReadTokens: number | null;
  cacheCreationTokens: number | null;
  costUsd: number | null;
  latencyMs: number | null;
  error: string | null;
};

export type SaveRunInput = {
  project: string;
  systemPrompt: string | null;
  userPrompt: string;
  temperature: number | null;
  maxTokens: number | null;
  results: RunResultInput[];
};

export function saveRun(input: SaveRunInput): number {
  const db = getDb();
  const createdAt = new Date().toISOString();

  const insertRun = db.prepare(
    `INSERT INTO runs (project, created_at, system_prompt, user_prompt, temperature, max_tokens)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const insertResult = db.prepare(
    `INSERT INTO run_results
      (run_id, model_id, model_name, response, input_tokens, output_tokens,
       cache_read_tokens, cache_creation_tokens, cost_usd, latency_ms, error)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  const tx = db.transaction((data: SaveRunInput) => {
    const info = insertRun.run(
      data.project,
      createdAt,
      data.systemPrompt,
      data.userPrompt,
      data.temperature,
      data.maxTokens,
    );
    const runId = Number(info.lastInsertRowid);
    for (const r of data.results) {
      insertResult.run(
        runId,
        r.modelId,
        r.modelName,
        r.response,
        r.inputTokens,
        r.outputTokens,
        r.cacheReadTokens,
        r.cacheCreationTokens,
        r.costUsd,
        r.latencyMs,
        r.error,
      );
    }
    return runId;
  });

  return tx(input);
}

export type RunListItem = {
  id: number;
  project: string;
  createdAt: string;
  userPrompt: string;
  modelIds: string;
  totalCost: number | null;
};

export function listRuns(project?: string): RunListItem[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.id, r.project, r.created_at as createdAt,
              substr(r.user_prompt, 1, 160) as userPrompt,
              GROUP_CONCAT(DISTINCT rr.model_id) as modelIds,
              SUM(rr.cost_usd) as totalCost
       FROM runs r
       LEFT JOIN run_results rr ON rr.run_id = r.id
       ${project ? "WHERE r.project = ?" : ""}
       GROUP BY r.id
       ORDER BY r.created_at DESC
       LIMIT 200`,
    )
    .all(...(project ? [project] : [])) as RunListItem[];
  return rows;
}

export type RunDetail = {
  id: number;
  project: string;
  createdAt: string;
  systemPrompt: string | null;
  userPrompt: string;
  temperature: number | null;
  maxTokens: number | null;
  results: {
    modelId: string;
    modelName: string;
    response: string | null;
    inputTokens: number | null;
    outputTokens: number | null;
    cacheReadTokens: number | null;
    cacheCreationTokens: number | null;
    costUsd: number | null;
    latencyMs: number | null;
    error: string | null;
  }[];
};

export function getRun(id: number): RunDetail | null {
  const db = getDb();
  const run = db
    .prepare(
      `SELECT id, project, created_at as createdAt,
              system_prompt as systemPrompt, user_prompt as userPrompt,
              temperature, max_tokens as maxTokens
       FROM runs WHERE id = ?`,
    )
    .get(id) as Omit<RunDetail, "results"> | undefined;
  if (!run) return null;

  const results = db
    .prepare(
      `SELECT model_id as modelId, model_name as modelName, response,
              input_tokens as inputTokens, output_tokens as outputTokens,
              cache_read_tokens as cacheReadTokens,
              cache_creation_tokens as cacheCreationTokens,
              cost_usd as costUsd, latency_ms as latencyMs, error
       FROM run_results WHERE run_id = ?`,
    )
    .all(id) as RunDetail["results"];

  return { ...run, results };
}

export function listProjects(): string[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT DISTINCT project FROM runs ORDER BY project ASC`)
    .all() as { project: string }[];
  return rows.map((r) => r.project);
}
