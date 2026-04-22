"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function HelpPanel() {
  return (
    <Dialog>
      <DialogTrigger className="h-7 px-3 text-xs rounded-md hover:bg-accent text-muted-foreground hover:text-foreground inline-flex items-center">
        How to use
      </DialogTrigger>
      <DialogContent className="w-[95vw] sm:max-w-3xl max-h-[85vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>How this playground maps to your app</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 text-sm leading-relaxed">
          <Section title="Los campos que ves">
            <Field
              name="Project"
              desc="Etiqueta libre para agrupar experimentos. Solo afecta al historial — no se envía al modelo."
              kind="local"
            />
            <Field
              name="System prompt"
              desc="Instrucciones fijas del asistente. En tu app es lo mismo para todos los usuarios y todas las llamadas — aquí es donde meterás descripciones de rol, reglas, tool schemas, ejemplos few-shot."
              kind="generic"
            />
            <Field
              name="User prompt"
              desc="Lo que cambia en cada llamada. En tu app es el input concreto del usuario (mensaje actual, pregunta, documento a resumir)."
              kind="per-call"
            />
            <Field
              name="Temperature"
              desc="0 = determinista. 0.7 = balance razonable. 1+ = más creativo. Sube solo si el output se siente mecánico."
              kind="tuning"
            />
            <Field
              name="Max tokens"
              desc="Tope de tokens de salida. Nunca limita el input. Ojo: si lo pones bajo, las respuestas largas se cortan."
              kind="tuning"
            />
          </Section>

          <Section title="Prompt caching — qué se cachea">
            <p>
              OpenRouter expone el caching nativo de cada proveedor (Anthropic,
              Google, DeepSeek). La idea: si envías el <em>mismo prefijo</em>{" "}
              en varias llamadas, el proveedor te cobra mucho menos por esos
              tokens (típicamente 10% del precio normal) y responde más rápido.
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>
                <strong>Sí se cachea</strong>: system prompt estable, definiciones
                de tools, ejemplos few-shot, contexto de documentos largos que
                se reutilizan entre usuarios.
              </li>
              <li>
                <strong>No se cachea</strong>: el último mensaje del usuario, el
                historial de la conversación actual (cambia cada turno), datos
                personales del usuario.
              </li>
              <li>
                <strong>Orden importa</strong>: el cache va por prefijo
                exacto. System idéntico primero → <em>hit</em>. Si metes algo
                variable al principio, rompes el cache para todo lo de después.
              </li>
            </ul>
            <p className="text-muted-foreground text-xs">
              Las badges verdes (“cache N”) en los resultados muestran cuántos
              tokens de input se sirvieron desde caché en esa llamada concreta.
              La primera llamada con un prompt nuevo raramente tiene cache hit.
            </p>
          </Section>

          <Section title="Cómo traducir esto a tu app">
            <ol className="list-decimal list-inside space-y-1">
              <li>
                Identifica <strong>qué es estable</strong> entre llamadas (rol,
                reglas, tools, knowledge base) → va al system prompt, en el
                mismo orden siempre.
              </li>
              <li>
                Identifica <strong>qué cambia por usuario</strong> (preferencias,
                historial propio) → normalmente va en mensajes de usuario, o al
                final del system si es largo pero estable <em>para ese user</em>.
              </li>
              <li>
                Identifica <strong>qué cambia cada turno</strong> (último input)
                → siempre como user message fresco.
              </li>
              <li>
                En este playground, meter todo el bloque “estable” en el system
                prompt te deja ver coste/latencia con/sin cache antes de llevarlo
                a producción.
              </li>
            </ol>
          </Section>

          <Section title="Cómo leer los números de cada run">
            <ul className="list-disc list-inside space-y-1">
              <li>
                <strong>in / out</strong>: tokens de input y output contados por
                el proveedor.
              </li>
              <li>
                <strong>$</strong>: coste real de esa llamada calculado con el
                pricing actual de OpenRouter (incluye descuento de cache read).
              </li>
              <li>
                <strong>latencia</strong>: tiempo total de la llamada HTTP. Con
                cache hits baja bastante.
              </li>
              <li>
                <strong>cache N</strong>: cuando aparece, N tokens vinieron de
                cache y se facturaron al precio reducido.
              </li>
            </ul>
          </Section>

          <Section title="Atajos">
            <ul className="list-disc list-inside space-y-1">
              <li>
                <kbd className="px-1 py-0.5 text-xs bg-muted rounded border">
                  ⌘/Ctrl + Enter
                </kbd>{" "}
                en el user prompt → Run.
              </li>
              <li>Click en una badge de modelo seleccionado → lo quita.</li>
              <li>/history → historial filtrable, reabre runs anteriores.</li>
            </ul>
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="text-sm font-semibold mb-2">{title}</h3>
      <div className="space-y-2 text-sm">{children}</div>
    </section>
  );
}

function Field({
  name,
  desc,
  kind,
}: {
  name: string;
  desc: string;
  kind: "generic" | "per-call" | "tuning" | "local";
}) {
  const label = {
    generic: "genérico / cacheable",
    "per-call": "varía por llamada",
    tuning: "tuning",
    local: "solo local",
  }[kind];
  const color = {
    generic: "bg-emerald-600/20 text-emerald-400 border-emerald-600/40",
    "per-call": "bg-sky-600/20 text-sky-400 border-sky-600/40",
    tuning: "bg-violet-600/20 text-violet-400 border-violet-600/40",
    local: "bg-muted text-muted-foreground border-border",
  }[kind];
  return (
    <div className="flex gap-3">
      <div className="w-32 shrink-0">
        <div className="font-medium">{name}</div>
        <div
          className={`inline-block mt-0.5 px-1.5 py-0.5 text-[10px] rounded border ${color}`}
        >
          {label}
        </div>
      </div>
      <div className="text-muted-foreground text-sm flex-1">{desc}</div>
    </div>
  );
}
