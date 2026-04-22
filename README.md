# AI Playground

Herramienta local para probar prompts contra múltiples LLMs vía OpenRouter.

## Arranque

```bash
npm install
cp .env.example .env.local    # edita y añade tu OPENROUTER_API_KEY
npm run dev                   # http://localhost:3023
```

## Stack

- Next.js 16 (App Router) · React 19
- Tailwind v4 · shadcn/ui
- better-sqlite3 (`playground.db` se crea solo en la raíz)

## Uso

- **`/`** — Playground: selecciona modelos, escribe prompt, dale a Run. `⌘/Ctrl+Enter` también dispara el run.
- **`/history`** — Historial filtrable por proyecto; reabre runs en el playground.
