## App server endpoints
- Each endpoint is a thin `src/routes/api/<name>.ts` that loads `src/lib/api/<name>.server.ts`; the handler verifies the bearer token itself and returns the status codes callers read, so the app calls it through `invokeApi` (`src/lib/apiInvoke.ts`).
- Read secrets with `env()` inside the handler, never at module scope: the published runtime injects them per request.
- Backend functions (`supabase/functions`) remain only for outside callers (webhooks, links in emails already sent) and scheduled jobs.
- Identify or locate a signed-out visitor only through `clientIp` (`clientIp.server.ts`): the published host sets `cf-connecting-ip` and `x-real-ip` itself, while `x-forwarded-for` arrives as the caller wrote it and would let anyone dodge rate limits or the US-only rule.
- Emails render with `renderEmail` and send with `sendEmail` (`email.server.ts`, plain HTTP to Resend) from templates in `emails/`, so no Node-only email SDK is bundled.
