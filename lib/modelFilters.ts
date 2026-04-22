import type { ApiModel } from "@/lib/types";

const LEGACY_PATTERNS: RegExp[] = [
  /(^|\/)(text-davinci|text-curie|text-babbage|text-ada|davinci|curie|babbage|ada)(-|$)/i,
  /gpt-3\.5/i,
  /gpt-4-0314|gpt-4-0613|gpt-4-1106|gpt-4-0125|gpt-4-32k|gpt-4-turbo-preview/i,
  /claude-1(\.|-|$)|claude-2(\.|-|$)|claude-instant/i,
  /palm-2|palm2/i,
  /command-(light|nightly)/i,
  /(^|\/)llama-2|llama2-/i,
  /\bj2-(ultra|mid|light)\b/i,
  /mistral-(tiny|small|medium)(?!-\d)/i,
  /gemini-1\.0|gemini-pro-1\.0|gemini-1\.5/i,
  /grok-1($|-)/i,
  /-vision-/i,
  /jamba-1\./i,
  /llava/i,
  /qwen(-|_)1/i,
  /yi-/i,
  /openhermes|nous-hermes|airoboros|hermes-3/i,
  /bagel|xwin|mythomax|mythomist|goliath|noromaid|toppy|weaver/i,
  /mancer|lumimaid|midnight-rose|rocinante|euryale/i,
];

export function isLegacyModel(m: ApiModel): boolean {
  const idLc = m.id.toLowerCase();
  const nameLc = m.name.toLowerCase();
  return LEGACY_PATTERNS.some((re) => re.test(idLc) || re.test(nameLc));
}

export function isFreeModel(m: ApiModel): boolean {
  const p = parseFloat(m.pricing?.prompt ?? "0");
  const c = parseFloat(m.pricing?.completion ?? "0");
  return p === 0 && c === 0;
}

export function totalPricePerMTok(m: ApiModel): number {
  const p = parseFloat(m.pricing?.prompt ?? "0");
  const c = parseFloat(m.pricing?.completion ?? "0");
  return (p + c) * 1_000_000;
}

export function inputPricePerMTok(m: ApiModel): number {
  return parseFloat(m.pricing?.prompt ?? "0") * 1_000_000;
}

export function outputPricePerMTok(m: ApiModel): number {
  return parseFloat(m.pricing?.completion ?? "0") * 1_000_000;
}

export const EXPENSIVE_INPUT_THRESHOLD_USD_PER_MTOK = 10;
export const VERY_EXPENSIVE_INPUT_THRESHOLD_USD_PER_MTOK = 30;

export function priceTier(
  m: ApiModel,
): "free" | "cheap" | "standard" | "expensive" | "very-expensive" {
  const input = inputPricePerMTok(m);
  if (input === 0 && outputPricePerMTok(m) === 0) return "free";
  if (input >= VERY_EXPENSIVE_INPUT_THRESHOLD_USD_PER_MTOK) return "very-expensive";
  if (input >= EXPENSIVE_INPUT_THRESHOLD_USD_PER_MTOK) return "expensive";
  if (input < 0.5) return "cheap";
  return "standard";
}

export type SortKey = "price-asc" | "price-desc" | "name" | "input" | "output";

export const SORT_LABELS: Record<SortKey, string> = {
  "price-asc": "Más barato primero",
  "price-desc": "Más caro primero",
  input: "Por precio de input",
  output: "Por precio de output",
  name: "Por nombre",
};

export type ProviderKey =
  | "openai"
  | "anthropic"
  | "google"
  | "xai"
  | "mistral"
  | "deepseek"
  | "meta"
  | "qwen";

export const PROVIDERS: { key: ProviderKey; label: string; idPrefix: string[] }[] = [
  { key: "openai", label: "OpenAI", idPrefix: ["openai/"] },
  { key: "anthropic", label: "Anthropic", idPrefix: ["anthropic/"] },
  { key: "google", label: "Google", idPrefix: ["google/"] },
  { key: "xai", label: "xAI", idPrefix: ["x-ai/", "xai/"] },
  { key: "mistral", label: "Mistral", idPrefix: ["mistralai/"] },
  { key: "deepseek", label: "DeepSeek", idPrefix: ["deepseek/"] },
  { key: "meta", label: "Meta", idPrefix: ["meta-llama/"] },
  { key: "qwen", label: "Qwen", idPrefix: ["qwen/"] },
];

export function modelProvider(m: ApiModel): ProviderKey | null {
  const id = m.id.toLowerCase();
  for (const p of PROVIDERS) {
    if (p.idPrefix.some((prefix) => id.startsWith(prefix))) return p.key;
  }
  return null;
}

function familyKey(m: ApiModel): string {
  return m.id
    .toLowerCase()
    .replace(/-\d{4}-\d{2}-\d{2}$/, "")
    .replace(/-\d{8}$/, "")
    .replace(/:(free|beta|extended|online|nitro)$/, "")
    .replace(/-v?\d+(\.\d+)*(?=(-|$))/g, "");
}

function familyRank(m: ApiModel): number {
  const verMatches = Array.from(m.id.matchAll(/[-v](\d+(?:\.\d+)+)/g));
  if (verMatches.length > 0) {
    const last = verMatches[verMatches.length - 1][1];
    const parts = last.split(".").map(Number);
    return parts.reduce((acc, p, i) => acc + p / Math.pow(100, i), 1000);
  }
  const singleVer = m.id.match(/[-v](\d+)(?=(-|:|$))/);
  if (singleVer) {
    const n = parseInt(singleVer[1], 10);
    if (n >= 1 && n < 100) return 1000 + n;
  }
  const date = m.id.match(/(\d{4})-?(\d{2})-?(\d{2})(?:$|:)/);
  if (date) {
    return parseInt(date[1] + date[2] + date[3], 10) / 1e10;
  }
  return 999;
}

export function dedupeModels(models: ApiModel[]): ApiModel[] {
  const groups = new Map<string, ApiModel[]>();
  for (const m of models) {
    const key = `${familyKey(m)}|${m.pricing.prompt}|${m.pricing.completion}`;
    const list = groups.get(key);
    if (list) list.push(m);
    else groups.set(key, [m]);
  }
  const kept: ApiModel[] = [];
  for (const group of groups.values()) {
    if (group.length === 1) {
      kept.push(group[0]);
      continue;
    }
    group.sort(
      (a, b) => familyRank(b) - familyRank(a) || a.id.length - b.id.length,
    );
    kept.push(group[0]);
  }
  return kept;
}

export function sortModels(models: ApiModel[], key: SortKey): ApiModel[] {
  const copy = [...models];
  switch (key) {
    case "price-asc":
      return copy.sort((a, b) => totalPricePerMTok(a) - totalPricePerMTok(b));
    case "price-desc":
      return copy.sort((a, b) => totalPricePerMTok(b) - totalPricePerMTok(a));
    case "input":
      return copy.sort((a, b) => inputPricePerMTok(a) - inputPricePerMTok(b));
    case "output":
      return copy.sort((a, b) => outputPricePerMTok(a) - outputPricePerMTok(b));
    case "name":
      return copy.sort((a, b) => a.name.localeCompare(b.name));
  }
}
