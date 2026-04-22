"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { ApiModel } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPricePerMTok } from "@/lib/format";
import {
  EXPENSIVE_INPUT_THRESHOLD_USD_PER_MTOK,
  VERY_EXPENSIVE_INPUT_THRESHOLD_USD_PER_MTOK,
  PROVIDERS,
  dedupeModels,
  inputPricePerMTok,
  isFreeModel,
  isLegacyModel,
  modelProvider,
  priceTier,
  sortModels,
  type ProviderKey,
  type SortKey,
} from "@/lib/modelFilters";

type Props = {
  models: ApiModel[];
  selected: string[];
  onChange: (next: string[]) => void;
  loading?: boolean;
};

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "price-asc", label: "€↑" },
  { key: "price-desc", label: "€↓" },
  { key: "name", label: "A-Z" },
];

export function ModelSelector({ models, selected, onChange, loading }: Props) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("price-asc");
  const [hideLegacy, setHideLegacy] = useState(true);
  const [onlyFree, setOnlyFree] = useState(false);
  const [hideExpensive, setHideExpensive] = useState(true);
  const [dedupe, setDedupe] = useState(true);
  const [providerFilter, setProviderFilter] = useState<Set<ProviderKey>>(
    () => new Set(),
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = models;
    if (providerFilter.size > 0) {
      list = list.filter((m) => {
        const p = modelProvider(m);
        return p !== null && providerFilter.has(p);
      });
    }
    if (hideLegacy) list = list.filter((m) => !isLegacyModel(m));
    if (onlyFree) list = list.filter(isFreeModel);
    if (hideExpensive && !onlyFree)
      list = list.filter(
        (m) =>
          inputPricePerMTok(m) < VERY_EXPENSIVE_INPUT_THRESHOLD_USD_PER_MTOK,
      );
    if (dedupe) list = dedupeModels(list);
    if (q) {
      list = list.filter(
        (m) =>
          m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q),
      );
    }
    return sortModels(list, sortKey);
  }, [
    models,
    query,
    sortKey,
    hideLegacy,
    onlyFree,
    hideExpensive,
    providerFilter,
    dedupe,
  ]);

  function toggle(id: string) {
    if (selected.includes(id)) onChange(selected.filter((x) => x !== id));
    else {
      const m = models.find((x) => x.id === id);
      if (
        m &&
        inputPricePerMTok(m) >= EXPENSIVE_INPUT_THRESHOLD_USD_PER_MTOK
      ) {
        const ok = confirm(
          `${m.name}\nInput ${formatPricePerMTok(m.pricing.prompt)} · Output ${formatPricePerMTok(m.pricing.completion)}\n\n¿Seguro?`,
        );
        if (!ok) return;
      }
      onChange([...selected, id]);
    }
  }

  function toggleProvider(key: ProviderKey) {
    setProviderFilter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-2 [&>*]:shrink-0">
      <div className="relative">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
        <Input
          placeholder={loading ? "Cargando modelos…" : "Buscar modelo…"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={loading}
          className="pl-7 h-8 text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1">
        <ProviderChip
          label="Todos"
          active={providerFilter.size === 0}
          onClick={() => setProviderFilter(new Set())}
        />
        {PROVIDERS.map((p) => (
          <ProviderChip
            key={p.key}
            label={p.label}
            active={providerFilter.has(p.key)}
            onClick={() => toggleProvider(p.key)}
          />
        ))}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
        <div className="flex rounded-md border overflow-hidden">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSortKey(opt.key)}
              className={`h-7 px-2 text-xs tabular-nums transition-colors ${
                sortKey === opt.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-transparent hover:bg-accent text-muted-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <FilterToggle
          label="Dedupe"
          active={dedupe}
          onChange={setDedupe}
          title="Oculta versiones obsoletas/fechadas cuando hay otra más nueva al mismo precio"
        />
        <FilterToggle
          label="Legacy"
          active={!hideLegacy}
          onChange={(v) => setHideLegacy(!v)}
        />
        <FilterToggle
          label="Solo free"
          active={onlyFree}
          onChange={setOnlyFree}
        />
        {!onlyFree && (
          <FilterToggle
            label={`>$${VERY_EXPENSIVE_INPUT_THRESHOLD_USD_PER_MTOK}`}
            active={!hideExpensive}
            onChange={(v) => setHideExpensive(!v)}
          />
        )}

        {selected.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 ml-auto text-xs px-2"
            onClick={() => onChange([])}
          >
            Limpiar
          </Button>
        )}
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-2 border-t">
          {selected.map((id) => {
            const m = models.find((x) => x.id === id);
            return (
              <Badge
                key={id}
                variant="secondary"
                className="cursor-pointer gap-1"
                onClick={() => toggle(id)}
                title="Click para quitar"
              >
                {m?.name ?? id}
                <X className="size-3" />
              </Badge>
            );
          })}
        </div>
      )}

      <div className="border rounded-md overflow-y-auto max-h-[50vh] divide-y divide-border">
        {filtered.length === 0 && !loading && (
          <div className="p-3 text-sm text-muted-foreground">
            Sin resultados. Ajusta filtros.
          </div>
        )}
        {filtered.slice(0, 300).map((m) => {
          const isSelected = selected.includes(m.id);
          const tier = priceTier(m);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggle(m.id)}
              className={`w-full text-left p-2 hover:bg-accent transition-colors ${
                isSelected ? "bg-accent" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium truncate">
                      {m.name}
                    </span>
                    {tier === "free" && (
                      <Badge className="bg-emerald-600 hover:bg-emerald-600 text-[10px] px-1 py-0 h-4">
                        free
                      </Badge>
                    )}
                    {tier === "expensive" && (
                      <Badge className="bg-amber-600 hover:bg-amber-600 text-[10px] px-1 py-0 h-4">
                        $$
                      </Badge>
                    )}
                    {tier === "very-expensive" && (
                      <Badge className="bg-red-600 hover:bg-red-600 text-[10px] px-1 py-0 h-4">
                        $$$
                      </Badge>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {m.id}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-0.5 shrink-0 text-[10px] tabular-nums">
                  <span className="text-muted-foreground">
                    in{" "}
                    <span className="text-foreground">
                      {formatPricePerMTok(m.pricing.prompt)}
                    </span>
                  </span>
                  <span className="text-muted-foreground">
                    out{" "}
                    <span className="text-foreground">
                      {formatPricePerMTok(m.pricing.completion)}
                    </span>
                  </span>
                </div>
              </div>
            </button>
          );
        })}
        {filtered.length > 300 && (
          <div className="p-2 text-xs text-muted-foreground">
            Mostrando 300 de {filtered.length}. Afina la búsqueda.
          </div>
        )}
      </div>
    </div>
  );
}

function FilterToggle({
  label,
  active,
  onChange,
  title,
}: {
  label: string;
  active: boolean;
  onChange: (v: boolean) => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={() => onChange(!active)}
      className={`h-7 px-2 text-xs rounded-md border transition-colors ${
        active
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-transparent text-muted-foreground border-border hover:bg-accent hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function ProviderChip({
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
      className={`h-6 px-2 text-[11px] rounded-full border transition-colors ${
        active
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-transparent text-muted-foreground border-border hover:bg-accent hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}
