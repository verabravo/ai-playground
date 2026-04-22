"use client";

import type { ApiRunResult } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import {
  formatCost,
  formatLatency,
  formatTokens,
} from "@/lib/format";

type Props = {
  results: ApiRunResult[];
  loading?: boolean;
  pendingModels?: string[];
};

export function ResultsGrid({ results, loading, pendingModels }: Props) {
  if (loading && pendingModels && pendingModels.length > 0) {
    return (
      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns: `repeat(${pendingModels.length}, minmax(320px, 1fr))`,
        }}
      >
        {pendingModels.map((id) => (
          <div
            key={id}
            className="border rounded-lg p-4 min-h-[220px] bg-card animate-pulse"
          >
            <div className="text-sm font-medium truncate">{id}</div>
            <div className="mt-4 h-3 bg-muted rounded w-5/6" />
            <div className="mt-2 h-3 bg-muted rounded w-4/6" />
            <div className="mt-2 h-3 bg-muted rounded w-3/4" />
            <div className="mt-2 h-3 bg-muted rounded w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-sm text-muted-foreground text-center py-16 border rounded-lg border-dashed">
        Los resultados aparecerán aquí.
      </div>
    );
  }

  return (
    <div
      className="grid gap-3"
      style={{
        gridTemplateColumns: `repeat(${results.length}, minmax(340px, 1fr))`,
      }}
    >
      {results.map((r) => {
        const cacheHit = (r.cacheReadTokens ?? 0) > 0;
        return (
          <div
            key={r.modelId}
            className="border rounded-lg flex flex-col bg-card overflow-hidden"
          >
            <div className="p-3 border-b bg-muted/30">
              <div className="text-sm font-medium truncate" title={r.modelName}>
                {r.modelName}
              </div>
              <div className="text-[11px] text-muted-foreground truncate font-mono">
                {r.modelId}
              </div>
            </div>

            <div className="p-3 flex-1 overflow-auto max-h-[600px]">
              {r.error ? (
                <div className="text-sm text-destructive whitespace-pre-wrap">
                  <div className="font-medium mb-1">Error</div>
                  {r.error}
                </div>
              ) : (
                <div className="text-sm whitespace-pre-wrap leading-relaxed">
                  {r.response}
                </div>
              )}
            </div>

            <div className="border-t px-2 py-1.5 flex flex-wrap gap-1 text-[11px]">
              <Badge variant="outline" title="Tokens de input">
                ↑ {formatTokens(r.inputTokens)}
              </Badge>
              <Badge variant="outline" title="Tokens de output">
                ↓ {formatTokens(r.outputTokens)}
              </Badge>
              <Badge variant="outline" title="Coste USD">
                {formatCost(r.costUsd)}
              </Badge>
              <Badge variant="outline" title="Latencia">
                ⏱ {formatLatency(r.latencyMs)}
              </Badge>
              {cacheHit && (
                <Badge
                  className="bg-emerald-600 hover:bg-emerald-600"
                  title="Tokens leídos desde caché"
                >
                  cache {formatTokens(r.cacheReadTokens)}
                </Badge>
              )}
              {(r.cacheCreationTokens ?? 0) > 0 && (
                <Badge
                  className="bg-sky-600 hover:bg-sky-600"
                  title="Tokens cacheados en esta llamada"
                >
                  +cache {formatTokens(r.cacheCreationTokens)}
                </Badge>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
