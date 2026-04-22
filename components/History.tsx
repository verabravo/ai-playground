"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ResultsGrid } from "@/components/ResultsGrid";
import type { ApiRunDetail, ApiRunListItem } from "@/lib/types";
import { formatCost } from "@/lib/format";

export function History() {
  const [projects, setProjects] = useState<string[]>([]);
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [runs, setRuns] = useState<ApiRunListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [detail, setDetail] = useState<ApiRunDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((j: { projects: string[] }) => setProjects(j.projects));
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = selectedProject
      ? `?project=${encodeURIComponent(selectedProject)}`
      : "";
    fetch(`/api/runs${qs}`)
      .then((r) => r.json())
      .then((j: { runs: ApiRunListItem[] }) => setRuns(j.runs))
      .finally(() => setLoading(false));
  }, [selectedProject]);

  async function openDetail(id: number) {
    const res = await fetch(`/api/runs/${id}`);
    const j = (await res.json()) as { run: ApiRunDetail };
    setDetail(j.run);
    setDetailOpen(true);
  }

  function reopenInPlayground(run: ApiRunDetail) {
    sessionStorage.setItem(
      "playground:reopen",
      JSON.stringify({
        project: run.project,
        systemPrompt: run.systemPrompt ?? "",
        userPrompt: run.userPrompt,
        temperature: run.temperature ?? 0.7,
        maxTokens: run.maxTokens ?? 1024,
        models: run.results.map((r) => r.modelId),
      }),
    );
    window.location.href = "/";
  }

  return (
    <div className="h-screen w-full flex flex-col">
      <header className="border-b px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Playground
          </Link>
          <span className="text-muted-foreground">·</span>
          <h1 className="text-base font-semibold">Historial</h1>
        </div>
        <div className="text-xs text-muted-foreground tabular-nums">
          {runs.length} run{runs.length === 1 ? "" : "s"}
        </div>
      </header>

      <div className="px-6 py-3 border-b flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground mr-1">Proyecto:</span>
        <ProjectChip
          label="Todos"
          active={selectedProject === null}
          onClick={() => setSelectedProject(null)}
        />
        {projects.map((p) => (
          <ProjectChip
            key={p}
            label={p}
            active={selectedProject === p}
            onClick={() =>
              setSelectedProject(selectedProject === p ? null : p)
            }
          />
        ))}
      </div>

      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <div className="text-sm text-muted-foreground text-center py-12">
            Cargando…
          </div>
        ) : runs.length === 0 ? (
          <div className="text-sm text-muted-foreground text-center py-16 border rounded-lg border-dashed">
            Aún no hay runs. Vuelve al playground y ejecuta un prompt.
          </div>
        ) : (
          <div className="grid gap-2">
            {runs.map((r) => (
              <button
                key={r.id}
                onClick={() => openDetail(r.id)}
                className="w-full text-left border rounded-lg p-3 bg-card hover:bg-accent transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatWhen(r.createdAt)}
                      </span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-muted text-foreground">
                        {r.project}
                      </span>
                    </div>
                    <div className="text-sm line-clamp-2">{r.userPrompt}</div>
                    {r.modelIds && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {r.modelIds.split(",").map((id) => (
                          <span
                            key={id}
                            className="text-[10px] font-mono text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded"
                          >
                            {id}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm tabular-nums">
                      {formatCost(r.totalCost)}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      coste total
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[1200px] max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>
              {detail ? `Run #${detail.id} · ${detail.project}` : ""}
            </DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground">
                  {new Date(detail.createdAt).toLocaleString("es-ES")} · temp{" "}
                  {detail.temperature ?? "—"} · max {detail.maxTokens ?? "—"}
                </div>
                <Button size="sm" onClick={() => reopenInPlayground(detail)}>
                  <RotateCcw className="size-3.5 mr-1.5" />
                  Reabrir en playground
                </Button>
              </div>
              {detail.systemPrompt && (
                <div>
                  <div className="text-xs font-medium mb-1 text-muted-foreground">
                    System
                  </div>
                  <div className="text-xs font-mono whitespace-pre-wrap bg-muted p-2 rounded border">
                    {detail.systemPrompt}
                  </div>
                </div>
              )}
              <div>
                <div className="text-xs font-medium mb-1 text-muted-foreground">
                  User
                </div>
                <div className="text-xs font-mono whitespace-pre-wrap bg-muted p-2 rounded border">
                  {detail.userPrompt}
                </div>
              </div>
              <ResultsGrid results={detail.results} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProjectChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-7 px-2.5 text-xs rounded-full border transition-colors ${
        active
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-transparent text-muted-foreground border-border hover:bg-accent hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function formatWhen(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return d.toLocaleString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
