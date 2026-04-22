const BASE_URL = "https://openrouter.ai/api/v1";
const SITE_URL = "http://localhost:3023";
const SITE_NAME = "AI Playground";

function apiKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY missing in .env.local");
  return key;
}

function baseHeaders(): HeadersInit {
  return {
    Authorization: `Bearer ${apiKey()}`,
    "HTTP-Referer": SITE_URL,
    "X-Title": SITE_NAME,
    "Content-Type": "application/json",
  };
}

export type OpenRouterModel = {
  id: string;
  name: string;
  pricing: {
    prompt: string;
    completion: string;
    input_cache_read?: string;
    input_cache_write?: string;
  };
  context_length?: number;
};

type ModelsCache = { at: number; data: OpenRouterModel[] };
let modelsCache: ModelsCache | null = null;
const MODELS_TTL_MS = 5 * 60 * 1000;

export async function getModels(): Promise<OpenRouterModel[]> {
  if (modelsCache && Date.now() - modelsCache.at < MODELS_TTL_MS) {
    return modelsCache.data;
  }

  const res = await fetch(`${BASE_URL}/models`, {
    headers: baseHeaders(),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`OpenRouter /models failed: ${res.status} ${res.statusText}`);
  }
  const json = (await res.json()) as { data: OpenRouterModel[] };
  const data = (json.data ?? []).filter((m) => {
    const p = m?.pricing?.prompt;
    const c = m?.pricing?.completion;
    if (typeof p !== "string" || typeof c !== "string") return false;
    const pN = parseFloat(p);
    const cN = parseFloat(c);
    if (!Number.isFinite(pN) || !Number.isFinite(cN)) return false;
    if (pN < 0 || cN < 0) return false;
    return true;
  });

  modelsCache = { at: Date.now(), data };
  return data;
}

export type RunPromptParams = {
  modelId: string;
  systemPrompt?: string | null;
  userPrompt: string;
  temperature?: number | null;
  maxTokens?: number | null;
};

export type RunPromptResult = {
  modelId: string;
  response: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheCreationTokens: number;
  latencyMs: number;
  raw: unknown;
};

type OrUsage = {
  prompt_tokens?: number;
  completion_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
  prompt_tokens_details?: { cached_tokens?: number };
};

type OrChoice = { message?: { content?: string | null } };

type OrChatResponse = {
  choices?: OrChoice[];
  usage?: OrUsage;
  error?: { message?: string };
};

export async function runPrompt(params: RunPromptParams): Promise<RunPromptResult> {
  const messages: { role: "system" | "user"; content: string }[] = [];
  if (params.systemPrompt && params.systemPrompt.trim()) {
    messages.push({ role: "system", content: params.systemPrompt });
  }
  messages.push({ role: "user", content: params.userPrompt });

  const body: Record<string, unknown> = {
    model: params.modelId,
    messages,
  };
  if (params.temperature != null) body.temperature = params.temperature;
  if (params.maxTokens != null) body.max_tokens = params.maxTokens;

  const start = Date.now();
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: baseHeaders(),
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const latencyMs = Date.now() - start;

  const rawText = await res.text();
  let json: OrChatResponse;
  try {
    json = JSON.parse(rawText) as OrChatResponse;
  } catch {
    throw new Error(
      `OpenRouter returned non-JSON (HTTP ${res.status}): ${rawText.slice(0, 200)}`,
    );
  }

  if (!res.ok || json.error) {
    const msg = json.error?.message ?? `HTTP ${res.status}`;
    throw new Error(msg);
  }

  const response = json.choices?.[0]?.message?.content ?? "";
  const u = json.usage ?? {};

  return {
    modelId: params.modelId,
    response,
    inputTokens: u.prompt_tokens ?? 0,
    outputTokens: u.completion_tokens ?? 0,
    cacheReadTokens:
      u.cache_read_input_tokens ?? u.prompt_tokens_details?.cached_tokens ?? 0,
    cacheCreationTokens: u.cache_creation_input_tokens ?? 0,
    latencyMs,
    raw: json,
  };
}

export function computeCost(
  model: OpenRouterModel,
  usage: {
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
    cacheCreationTokens: number;
  },
): number {
  const promptPrice = parseFloat(model.pricing.prompt || "0");
  const completionPrice = parseFloat(model.pricing.completion || "0");
  const cacheReadPrice = parseFloat(model.pricing.input_cache_read || "0");
  const cacheWritePrice = parseFloat(model.pricing.input_cache_write || "0");

  const nonCachedInput = Math.max(0, usage.inputTokens - usage.cacheReadTokens);

  return (
    nonCachedInput * promptPrice +
    usage.outputTokens * completionPrice +
    usage.cacheReadTokens * cacheReadPrice +
    usage.cacheCreationTokens * cacheWritePrice
  );
}
