export function formatPricePerMTok(price: string | undefined): string {
  if (!price) return "—";
  const n = parseFloat(price);
  if (!Number.isFinite(n)) return "—";
  if (n < 0) return "dynamic";
  if (n === 0) return "free";
  const perM = n * 1_000_000;
  if (perM < 0.01) return `$${perM.toFixed(4)}/M`;
  if (perM < 1) return `$${perM.toFixed(3)}/M`;
  return `$${perM.toFixed(2)}/M`;
}

export function formatCost(usd: number | null | undefined): string {
  if (usd == null) return "—";
  if (usd === 0) return "$0";
  if (usd >= 1) return `$${usd.toFixed(4)}`;
  if (usd >= 0.01) return `$${usd.toFixed(5)}`;
  if (usd >= 0.0001) return `$${usd.toFixed(6)}`;
  if (usd >= 0.000001) return `$${usd.toFixed(8)}`;
  return `$${usd.toFixed(10)}`;
}

export function formatTokens(n: number | null | undefined): string {
  if (n == null) return "—";
  return n.toLocaleString();
}

export function formatLatency(ms: number | null | undefined): string {
  if (ms == null) return "—";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}
