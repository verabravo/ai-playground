"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";

type Props = {
  value: string;
  onChange: (v: string) => void;
};

export function ProjectPicker({ value, onChange }: Props) {
  const [projects, setProjects] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((j: { projects: string[] }) => setProjects(j.projects))
      .catch(() => {});
  }, []);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) {
        setOpen(false);
        setCreating(false);
        setNewName("");
      }
    }
    if (open) document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  function pick(p: string) {
    onChange(p);
    setOpen(false);
    setCreating(false);
    setNewName("");
  }

  function createNew() {
    const name = newName.trim();
    if (!name) return;
    onChange(name);
    if (!projects.includes(name)) setProjects((prev) => [...prev, name].sort());
    setOpen(false);
    setCreating(false);
    setNewName("");
  }

  const all = projects.includes(value) ? projects : [value, ...projects];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 h-8 px-3 text-sm rounded-md border bg-transparent hover:bg-accent transition-colors"
      >
        <span className="truncate">{value || "Selecciona proyecto"}</span>
        <ChevronsUpDown className="size-3.5 text-muted-foreground shrink-0" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 overflow-hidden">
          <div className="max-h-64 overflow-auto py-1">
            {all.length === 0 && !creating && (
              <div className="px-3 py-2 text-xs text-muted-foreground">
                Aún no hay proyectos. Crea uno.
              </div>
            )}
            {all.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => pick(p)}
                className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-sm text-left hover:bg-accent"
              >
                <span className="truncate">{p}</span>
                {p === value && (
                  <Check className="size-3.5 text-muted-foreground" />
                )}
              </button>
            ))}
          </div>

          <div className="border-t p-1.5">
            {creating ? (
              <div className="flex items-center gap-1">
                <Input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") createNew();
                    if (e.key === "Escape") {
                      setCreating(false);
                      setNewName("");
                    }
                  }}
                  placeholder="Nombre del proyecto"
                  className="h-7 text-xs"
                />
                <button
                  type="button"
                  onClick={createNew}
                  className="h-7 px-2 text-xs rounded-md bg-primary text-primary-foreground disabled:opacity-50"
                  disabled={!newName.trim()}
                >
                  OK
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-accent rounded"
              >
                <Plus className="size-3.5" />
                Nuevo proyecto
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
