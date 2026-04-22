export type ApiModel = {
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

export type ApiRunResult = {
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

export type ApiRunResponse = {
  runId: number;
  results: ApiRunResult[];
};

export type ApiRunListItem = {
  id: number;
  project: string;
  createdAt: string;
  userPrompt: string;
  modelIds: string | null;
  totalCost: number | null;
};

export type ApiRunDetail = {
  id: number;
  project: string;
  createdAt: string;
  systemPrompt: string | null;
  userPrompt: string;
  temperature: number | null;
  maxTokens: number | null;
  results: ApiRunResult[];
};
