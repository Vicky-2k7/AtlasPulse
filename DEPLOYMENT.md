# Deployment

## 1. Environments

| Environment | Purpose | URL |
| --- | --- | --- |
| Local | Development, Wrangler/workerd | `http://127.0.0.1:8787` (worker), Vite on `http://127.0.0.1:5173` |
| Preview | Checks on the real runtime | Sites preview URL |
| Production | Public | Custom domain, once verified |

Preview and production have separate D1 databases and separate secret values. Never test destructive flows against production.

## 2. Build and deploy shape

- `npm run build` produces `dist/` (static SPA assets) and the Worker bundle.
- The Worker serves `env.ASSETS.fetch(request)` for static files and Hono routes for `/api/*`.
- Deploy uses a Sites manifest: entrypoint, `compatibilityDate`, modules, `assetsDirectory`, `spa: true`.
- No secrets and no source maps in the upload.
- One Cloud Run style cron is **not** available. Refresh happens on request with `ctx.waitUntil`.

## 3. First deploy steps (Phase 7)

1. `sites create` → keep the site id in the workspace (not in `.freebuff/project-id`).
2. `sites_setup add_storage` with `DB` (D1). Add `FILES` (R2) only if a real need appears.
3. `sites_setup enable_auth` with the local Worker origin; install `@freebuff/auth`; follow its `AGENTS.md`.
4. Run migrations against the local D1 first, then preview.
5. Deploy to preview. Keep published = false until checks pass.
6. Add secrets in Sites → Secrets (preview and production separately).
7. Verify routes, sign-in, one private write, and one provider call per feature.
8. Publish preview, then production, only with the user's approval.

## 4. Checks after a deploy

- Response headers on `/`, `/api/health`, a static asset.
- `GET /api/health` lists each provider as `ok`, `degraded` or `not_configured`.
- One live call per provider, with the `fetchedAt` shown in the UI.
- Signed-out private route returns 401 in the browser.
- Full sign-in, reload, sign-out.
- Two accounts, no shared data.
- Console clean on every route.

## 5. Domain

**Verified 2026-12-13:**

| Domain | Status | Evidence |
| --- | --- | --- |
| `atlaspulse.app` | **Registered by a third party** | RDAP record from `pubapi.registry.google`; nameservers `algin.ns.cloudflare.com`, `irma.ns.cloudflare.com` |
| `atlaspulse.com` | **Registered and in use** | RDAP from Verisign; A record `76.76.21.21` (Vercel). The business "Atlas Pulse" (atlaspulse.com) does investment research and model portfolios |
| `atlaspulse.net`, `atlaspulse.org`, `atlaspulse.xyz`, `pulseatlas.app` | Registered | RDAP |
| `getatlaspulse.com`, `atlaspulse.dev`, `atlaspulse.world` | No RDAP record found — **probably free, not proven** | Absence of a record is not proof. Confirm at a registrar before relying on it |

**Trademark note.** "Atlas Pulse" is used by an investment research business at atlaspulse.com. This is a real conflict risk for a product that shows financial reference rates. I cannot give legal clearance; a trademark attorney must check relevant classes. Do not invest in branding before that check.

Recommendation:
1. Do not promise `atlaspulse.app`.
2. Keep the domain fully configurable (`APP_ORIGIN`, `VITE_APP_ORIGIN`).
3. Ship the first release on the Sites URL.
4. Pick a name that passes a clearance check before buying a domain. Candidates to check with a registrar and an attorney: `atlaspulse.dev`, `getatlaspulse.com`, or a distinct new name.

Custom domain wiring (when a domain exists): add the domain in Sites, set the DNS record Sites returns, wait for the certificate, then set `APP_ORIGIN` and `VITE_APP_ORIGIN` to the new origin and update the sign-in callback if the provider requires it.

## 6. Rollback

- Deploy a previous build (the manifest is reproducible from git).
- D1 migrations are forward-only and additive. No destructive migration without a backup and the user's approval.
- If a provider is misbehaving, its feature flag (`FEATURE_<PROVIDER>=off`) hides the widget and the health check reports `disabled`.

## 7. Backups

- `wrangler d1 export` before each migration in preview and production.
- Keep the export outside the repo.
