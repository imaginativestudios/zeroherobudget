## App server endpoints
- Each endpoint is a thin `src/routes/api/<name>.ts` that loads `src/lib/api/<name>.server.ts`; the handler verifies the bearer token itself and returns the status codes callers read, so the app calls it through `invokeApi` (`src/lib/apiInvoke.ts`).
- Read secrets with `env()` inside the handler, never at module scope: the published runtime injects them per request.
- Backend functions (`supabase/functions`) remain only for outside callers, scheduled jobs, and work that depends on the visitor IP or email rendering until those are verified on the published host.
