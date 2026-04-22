"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";

type Props = {
  systemPrompt: string;
  onSystemPrompt: (v: string) => void;
  temperature: number;
  onTemperature: (v: number) => void;
  maxTokens: number;
  onMaxTokens: (v: number) => void;
};

export function PromptEditor({
  systemPrompt,
  onSystemPrompt,
  temperature,
  onTemperature,
  maxTokens,
  onMaxTokens,
}: Props) {
  const [systemOpen, setSystemOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <button
          type="button"
          onClick={() => setSystemOpen((v) => !v)}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          {systemOpen ? (
            <ChevronDown className="size-3.5" />
          ) : (
            <ChevronRight className="size-3.5" />
          )}
          System prompt
          {systemPrompt && !systemOpen && (
            <span className="ml-1 text-[11px]">
              ({systemPrompt.length} chars)
            </span>
          )}
        </button>
        {systemOpen && (
          <Textarea
            value={systemPrompt}
            onChange={(e) => onSystemPrompt(e.target.value)}
            placeholder="Instrucciones fijas del asistente (opcional)…"
            className="mt-2 min-h-[120px] max-h-[260px] overflow-auto font-mono text-xs"
          />
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs">Temperature</Label>
          <span className="text-xs tabular-nums text-muted-foreground">
            {temperature.toFixed(2)}
          </span>
        </div>
        <Slider
          value={[temperature]}
          onValueChange={(v) =>
            onTemperature(Array.isArray(v) ? (v[0] ?? 0) : v)
          }
          min={0}
          max={2}
          step={0.05}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs">Max tokens (output)</Label>
          <span className="text-xs tabular-nums text-muted-foreground">
            {maxTokens === 0
              ? "sin límite"
              : maxTokens >= 1024
                ? `${(maxTokens / 1024).toFixed(1)}k`
                : maxTokens}
          </span>
        </div>
        <Slider
          value={[maxTokens]}
          onValueChange={(v) =>
            onMaxTokens(Array.isArray(v) ? (v[0] ?? 0) : v)
          }
          min={0}
          max={65536}
          step={128}
        />
      </div>
    </div>
  );
}
