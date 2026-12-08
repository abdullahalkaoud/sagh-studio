# Sagh dashboard (/admin/dashboard/)

Card SAG-125. The repo is public: no data, token or client name goes into any file here.

## Server side

`worker.js` guards the dashboard. `wrangler.jsonc` sends `/api/*` and `/admin/dashboard*` through the Worker first; everything else is served straight from `dist/`.

- `/admin/dashboard*`: served from `dist/` only with a valid `sagh_dash` session cookie, else a 302 to `/api/dash/login?next=<path>`.
- `/api/dash/login`: GitHub login (scope `read:user`) through the same OAuth app as the CMS and the same callback `/api/callback`. The dashboard's OAuth state starts with `dash.` and is checked against its own cookie `sagh_dash_state`; any other state runs the CMS login exactly as before.
- After login the Worker reads `GET https://api.github.com/user`, checks `login` against `DASH_ALLOWED_USERS`, then sets `sagh_dash` = `base64url({"login","exp"}).base64url(HMAC-SHA256)`, 8 hours, `HttpOnly; Secure; SameSite=Lax; Path=/`. The GitHub token is not kept. The allow-list is checked again on every request, so removing a name locks that user out at once. Changing `DASH_SESSION_SECRET` signs everyone out.
- `/api/dash/logout`: clears the cookie, 302 to `/`.
- `/api/dash/data` (session required, else 401 JSON): `{ generated_at, sources: { briefs: {status: live|not_configured|error, count}, deals: {status: demo}, kanban: {status: not_connected}, hafiztha: {status: not_connected} }, leads: [...] }`.
  Each lead has only: `ref, received_at, lang, name, project_name, services, budget, timeline, source, status (new|contacted), last_contact`, newest first, last 180 days. No phone, email or free-text answers. The Sheet is read server side (8 s timeout, 60 s in-memory cache); a failure shows as `status: "error"` with no detail.
- Every dashboard and `/api/dash` response carries `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`; `robots.txt` (made by build.js) already disallows `/admin/`.

### Secrets Abdullah adds (Cloudflare → Workers → sagh → Settings → Variables and Secrets, type Secret)

- `DASH_SESSION_SECRET`: a random string of 32+ characters. Missing or shorter = dashboard off (503); the CMS keeps working.
- `DASH_ALLOWED_USERS`: GitHub logins allowed in, comma separated, not case sensitive. Empty = nobody.
- `BRIEF_READ_URL`: the client-brief Apps Script web app URL (the one ending in `/exec`).
- `BRIEF_READ_TOKEN`: the Sheet's read token (`BRIEF_READ_TOKEN` in Script Properties). Without these two, leads show as demo (`not_configured`).

The GitHub OAuth app needs nothing new: same app, same callback URL. `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` stay as they are.

### Tests and local run

- Tests: `node --test test/` (no dependencies; GitHub and the Sheet are stubbed).
- Local: `node build.js`, then put made-up values in `.dev.vars` (gitignored) and run `npx wrangler dev`:

```
DASH_SESSION_SECRET=local-only-secret-at-least-32-characters
DASH_ALLOWED_USERS=your-github-login
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
```

  The real GitHub login cannot finish on localhost (the OAuth app's callback is the live site), so locally you check the redirects, 401/503 and `not_configured` paths; to see the page, sign a test cookie with the local secret.
