import { NextRequest, NextResponse } from "next/server";
import {
  computeCost,
  getModels,
  runPrompt,
  type OpenRouterModel,
} from "@/lib/openrouter";
import { listRuns, saveRun, type RunResultInput } from "@/lib/db";

export const dynamic = "force-dynamic";

type PostBody = {
  project?: string;
  systemPrompt?: string;
  userPrompt?: string;
  models?: string[];
  temperature?: number;
  maxTokens?: number;
};

export async function POST(req: NextRequest) {
  let body: PostBody;
  try {
    body = (await req.json()) as PostBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const userPrompt = body.userPrompt?.trim();
  const modelIds = Array.isArray(body.models) ? body.models : [];
  if (!userPrompt) {
    return NextResponse.json({ error: "userPrompt is required" }, { status: 400 });
  }
  if (modelIds.length === 0) {
    return NextResponse.json({ error: "At least one model is required" }, { status: 400 });
  }

  const allModels = await getModels();
  const modelMap = new Map<string, OpenRouterModel>(allModels.map((m) => [m.id, m]));

  const temperature = typeof body.temperature === "number" ? body.temperature : null;
  const maxTokens = typeof body.maxTokens === "number" && body.maxTokens > 0 ? body.maxTokens : null;
  const systemPrompt = body.systemPrompt?.trim() || null;
  const project = body.project?.trim() || "default";

  const settled = await Promise.all(
    modelIds.map(async (modelId): Promise<RunResultInput> => {
      const model = modelMap.get(modelId);
      const modelName = model?.name ?? modelId;
      try {
        const r = await runPrompt({
          modelId,
          systemPrompt,
          userPrompt,
          temperature,
          maxTokens,
        });
        const cost = model
          ? computeCost(model, {
              inputTokens: r.inputTokens,
              outputTokens: r.outputTokens,
              cacheReadTokens: r.cacheReadTokens,
              cacheCreationTokens: r.cacheCreationTokens,
            })
          : null;
        return {
          modelId,
          modelName,
          response: r.response,
          inputTokens: r.inputTokens,
          outputTokens: r.outputTokens,
          cacheReadTokens: r.cacheReadTokens,
          cacheCreationTokens: r.cacheCreationTokens,
          costUsd: cost,
          latencyMs: r.latencyMs,
          error: null,
        };
      } catch (e) {
        return {
          modelId,
          modelName,
          response: null,
          inputTokens: null,
          outputTokens: null,
          cacheReadTokens: null,
          cacheCreationTokens: null,
          costUsd: null,
          latencyMs: null,
          error: e instanceof Error ? e.message : "Unknown error",
        };
      }
    }),
  );

  const runId = saveRun({
    project,
    systemPrompt,
    userPrompt,
    temperature,
    maxTokens,
    results: settled,
  });

  return NextResponse.json({ runId, results: settled });
}

export async function GET(req: NextRequest) {
  const project = req.nextUrl.searchParams.get("project") ?? undefined;
  const runs = listRuns(project);
  return NextResponse.json({ runs });
}
