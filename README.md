# Prayer Partner

Standalone app for managing prayer partners, prayer lists, daily reminders, and prayer session tracking.

Built from the same stack as the Scripture and Solace monorepo (React + Vite, Express, PostgreSQL, Drizzle, Auth0 session auth).

## Product proposal

See [docs/proposals/prayer-partner-standalone-app.md](docs/proposals/prayer-partner-standalone-app.md).

## Development

```bash
pnpm install
cp server/.env.example server/.env   # or use postinstall
pnpm run db:migrate
pnpm run dev
```

Client: http://localhost:5173 (default Vite port)  
API: http://localhost:8080

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm run dev` | Client + API in parallel |
| `pnpm run lint` | ESLint (client + server) |
| `pnpm run tsc` | Typecheck |
| `pnpm run test` | Vitest (client + server) |
| `pnpm run build` | Production client build |
| `pnpm run db:migrate` | Apply SQL migrations |

## Deployment

Neon + Render (API) + Vercel (SPA). See `docs/deployment/` and `render.yaml`.
