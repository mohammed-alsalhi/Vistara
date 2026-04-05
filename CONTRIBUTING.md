# Contributing

## Development setup

```bash
npm install
cp .env.local.example .env.local
# Fill in env vars, run the SQL migration in Supabase
npm run dev
```

## Code style

- TypeScript strict mode — no `any` except where unavoidable in third-party interop
- No default exports from `lib/` files — named exports only
- Component files use default exports (Next.js page convention)
- All API routes return `NextResponse.json(...)` — never raw `Response`

## Component library notes

This project uses shadcn/ui backed by **`@base-ui/react`**, not Radix UI. Key differences:

- `Button` has no `asChild` prop — render a plain `<a>` with `buttonVariants()` instead
- `Accordion` uses `multiple` (boolean) instead of `type="multiple"`
- If adding new shadcn components, run `npx shadcn@latest add <component>` — do not copy from Radix-backed docs

## Adding a new page

1. Create `src/app/<route>/page.tsx`
2. Add a link to `src/components/Nav.tsx` if it should appear in the nav
3. Add any required API routes under `src/app/api/`

## Adding a new API route

- Use `NextRequest` / `NextResponse` from `next/server`
- Access Supabase via the `supabase` export from `@/lib/supabase` (lazy proxy — safe at build time)
- TMDB helpers live in `@/lib/tmdb` — add new fetch functions there rather than inlining `fetch` calls in routes
- All shared types go in `@/lib/types.ts`

## Database changes

- Add a new numbered migration file in `supabase/migrations/` (e.g. `002_add_notes.sql`)
- Run it manually in the Supabase SQL editor
- Update `ARCHITECTURE.md` data model section to reflect the change

## Environment variables

| Variable | Used in | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client + server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + server | Supabase anon/public key |
| `TMDB_API_KEY` | Server only | TMDB v4 bearer token |
| `OMDB_API_KEY` | Server only | OMDB API key — optional, ratings hidden if absent |
| `ANTHROPIC_API_KEY` | Server only | Auto-picked up by `@anthropic-ai/sdk` |

`NEXT_PUBLIC_` variables are embedded in the client bundle — do not put secrets in them.

## Checks before committing

```bash
npx tsc --noEmit   # type check
npm run lint        # ESLint
npm run build       # ensure production build passes
```
