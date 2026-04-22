"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { ModelSelector } from "@/components/ModelSelector";
import { PromptEditor } from "@/components/PromptEditor";
import { ResultsGrid } from "@/components/ResultsGrid";
import { HelpPanel } from "@/components/HelpPanel";
import { ProjectPicker } from "@/components/ProjectPicker";
import type { ApiModel, ApiRunResponse, ApiRunResult } from "@/lib/types";

type ReopenState = {
  project: string;
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  maxTokens: number;
  models: string[];
};

export function Playground() {
  const [models, setModels] = useState<ApiModel[]>([]);
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelsError, setModelsError] = useState<string | null>(null);

  const [project, setProject] = useState("default");
  const [selected, setSelected] = useState<string[]>([]);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [userPrompt, setUserPrompt] = useState("");
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(0);

  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<ApiRunResult[]>([]);
  const [runError, setRunError] = useState<string | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("playground:reopen");
    if (!raw) return;
    sessionStorage.removeItem("playground:reopen");
    try {
      const s = JSON.parse(raw) as ReopenState;
      setProject(s.project);
      setSystemPrompt(s.systemPrompt);
      setUserPrompt(s.userPrompt);
      setTemperature(s.temperature);
      setMaxTokens(s.maxTokens);
      setSelected(s.models);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setModelsLoading(true);
        const res = await fetch("/api/models");
        const json = (await res.json()) as
          | { models: ApiModel[] }
          | { error: string };
        if (cancelled) return;
        if ("error" in json) setModelsError(json.error);
        else setModels(json.models);
      } catch (e) {
        if (!cancelled)
          setModelsError(e instanceof Error ? e.message : "Error al cargar");
      } finally {
        if (!cancelled) setModelsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const canRun =
    !running && selected.length > 0 && userPrompt.trim().length > 0;

  const run = useCallback(async () => {
    if (!canRun) return;
    setRunning(true);
    setRunError(null);
    setResults([]);
    try {
      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project: project.trim() || "default",
          systemPrompt,
          userPrompt,
          models: selected,
          temperature,
          maxTokens,
        }),
      });
      const json = (await res.json()) as ApiRunResponse | { error: string };
      if ("error" in json) setRunError(json.error);
      else setResults(json.results);
    } catch (e) {
      setRunError(e instanceof Error ? e.message : "Error al ejecutar");
    } finally {
      setRunning(false);
    }
  }, [canRun, project, systemPrompt, userPrompt, selected, temperature, maxTokens]);

  return (
    <div className="flex h-screen w-full">
      <aside className="w-[400px] shrink-0 border-r flex flex-col">
        <div className="p-4 border-b flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-semibold">AI Playground</div>
            <div className="text-[11px] text-muted-foreground">
              OpenRouter · localhost:3023
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <HelpPanel />
            <Link
              href="/history"
              className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-accent"
            >
              Historial
            </Link>
          </div>
        </div>

        <div className="p-4 flex flex-col gap-4 overflow-y-auto flex-1 [&>*]:shrink-0">
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Proyecto</Label>
            <ProjectPicker value={project} onChange={setProject} />
          </div>

          <Separator />

          <div className="flex flex-col gap-1">
            <Label className="text-xs">Modelos</Label>
            {modelsError && (
              <div className="text-xs text-destructive">{modelsError}</div>
            )}
            <ModelSelector
              models={models}
              selected={selected}
              onChange={setSelected}
              loading={modelsLoading}
            />
          </div>

          <Separator />

          <PromptEditor
            systemPrompt={systemPrompt}
            onSystemPrompt={setSystemPrompt}
            temperature={temperature}
            onTemperature={setTemperature}
            maxTokens={maxTokens}
            onMaxTokens={setMaxTokens}
          />
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-1">
            <Label className="text-xs">User prompt</Label>
            <span className="text-[11px] text-muted-foreground">
              {userPrompt.length > 0 ? `${userPrompt.length} chars` : " "}
            </span>
          </div>
          <div className="relative">
            <Textarea
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              placeholder="Escribe tu prompt… (⌘/Ctrl+Enter para enviar)"
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") run();
              }}
              className="min-h-[140px] max-h-[340px] overflow-auto font-mono text-sm pr-14"
            />
            <Button
              size="icon"
              className="absolute bottom-2 right-2 h-9 w-9"
              disabled={!canRun}
              onClick={run}
              title={canRun ? "Enviar (⌘/Ctrl+Enter)" : "Selecciona modelos y escribe un prompt"}
            >
              <Send className="size-4" />
            </Button>
          </div>
          {running && (
            <div className="text-xs text-muted-foreground mt-2">
              Ejecutando en {selected.length} modelo{selected.length === 1 ? "" : "s"}…
            </div>
          )}
          {!running && selected.length === 0 && (
            <div className="text-xs text-muted-foreground mt-2">
              Selecciona uno o más modelos en el panel izquierdo.
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto p-4">
          {runError && (
            <div className="mb-3 text-sm text-destructive border border-destructive/40 bg-destructive/10 rounded-md p-2">
              {runError}
            </div>
          )}
          <ResultsGrid
            results={results}
            loading={running}
            pendingModels={selected}
          />
        </div>
      </main>
    </div>
  );
}
