# CLAUDE.md

Guidance for Claude Code (and future contributors) working in this repo.

## What this is

A Next.js (App Router) proof-of-concept exercising LoginRadius's Customer Identity API
directly via server-side `fetch` calls — no official LoginRadius SDK is installed.
All LoginRadius integration lives in [lib/loginradius.ts](lib/loginradius.ts).

Auth state is a single LoginRadius access token stored in an httpOnly cookie
(`AUTH_COOKIE_NAME` = `lr_access_token`, see [lib/loginradius.ts](lib/loginradius.ts)).
There is no session store of our own — every "session" concept in this app maps directly
to a LoginRadius access token.

## LoginRadius has no official public API reference indexed anywhere reliable

This is the important bit. Context7 (`/websites/loginradius`) and loginradius.com's own docs
site are **incomplete and cannot be trusted as the sole source** for endpoint paths, HTTP
methods, or response shapes — several endpoints used in earlier iterations of this codebase
were fabricated by trusting doc-search summaries that looked plausible but didn't correspond
to any real API (e.g. an invented `identity/v2/auth/account/accesshistory` "access history"
endpoint that returned 404 "resource not found" in production).

**Do not trust a LoginRadius endpoint path, HTTP method, or response shape unless you have
verified it against actual SDK source code.** LoginRadius's own official SDKs are the ground
truth — every one of them (Python, Node.js, PHP, Java, Go, Ruby, iOS, Android, .NET,
ColdFusion, HTML5, Elixir) wraps the same REST API and hardcodes the real resource paths,
so cross-checking 2-3 of them is enough to confirm a path is real.

### How to verify an endpoint before using it

Use the GitHub MCP tool `mcp__github__search_code` (or `gh api search/code` via the `gh` CLI
if MCP isn't available) scoped to `org:LoginRadius`. This searches all LoginRadius SDK repos
at once.

```
mcp__github__search_code(query: "org:LoginRadius <feature keyword>")
```

Useful searches that have worked well:

- `org:LoginRadius "invalidate"` — token invalidation endpoints
- `org:LoginRadius "GetActiveSession" OR "get_active_session" OR "getActiveSession"` —
  active session listing
- `org:LoginRadius "accesshistory"` / `"access-history"` / `"AccessHistory"` — sanity-check
  before trusting a doc mentioning "access history" (returns **zero hits** across the whole
  org — confirming this API does not exist)
- `repo:LoginRadius/python-sdk "def get_active_session"` — find the exact Python method
- `repo:LoginRadius/node-js-sdk "authInValidateAccessToken"` — find the exact Node method

Once you find a match, use `mcp__github__search_code` results to get the file's
`object_url` (a GitHub Contents API URL), then `WebFetch` that URL directly (or ask an agent
to) to read the actual `resource_path` / `resourcePath` string, HTTP verb, and query
parameters out of the source. The Python SDK
(`lib/LoginRadius/api/<category>/<category>_api.py`) is usually the clearest to read — it's
un-minified and has docstrings.

The **Node.js SDK** (`LoginRadius/node-js-sdk`,
`loginradius-sdk/sdk/api/<category>/<category>Api.js`) is the best source for exact query
parameter *names* (e.g. `key`/`secret`/`token` vs `apikey`/`apisecret`/`access_token` — these
are inconsistent between endpoint families, so don't assume).

The **docs_archived** repo (`LoginRadius/docs_archived`,
`content/references/api/<category>/index.md`) sometimes has full sample request/response
JSON in a `try-me-out` block — useful for confirming response field names and shapes, but
cross-check the resource path against an SDK since this repo is, as the name says, archived
and may be stale.

### Verified endpoints in use by this codebase

| Purpose | Method | Path | Notes |
|---|---|---|---|
| Get SOTT token | GET | `/identity/v2/manage/account/sott` | query: `apikey`, `apisecret` |
| Email/password login | POST | `/identity/v2/auth/login` | query: `apikey`; body: `email`, `password` |
| Get profile by access token | GET | `/identity/v2/auth/account` | query: `apikey`; header: `Authorization: Bearer <token>` |
| Get active sessions | GET | `/api/v2/access_token/activesession` | query: `key` (apikey), `secret` (apisecret), `token` (access token) — note: base path is `api/v2`, **not** `identity/v2`, and requires the API **secret** server-side |
| Invalidate access token | GET | `/identity/v2/auth/access_token/invalidate` | query: `apikey`, `access_token` — confirmed `GET`, not `PUT`, across every SDK checked |

See [lib/loginradius.ts](lib/loginradius.ts) for the implementations
(`getSott`, `loginRadiusRequest`, `getProfileByAccessToken`, `getActiveSessions`,
`invalidateAccessToken`).

### Endpoints confirmed NOT to exist (don't reintroduce these)

- `identity/v2/auth/account/accesshistory` ("access history" / login activity log) —
  zero hits searching `org:LoginRadius` for `accesshistory`, `access-history`, or
  `AccessHistory`. There is no per-login audit trail API exposed to end users; the closest
  real thing is `Get Active Session Details` (`/api/v2/access_token/activesession`), which
  lists currently-active sessions (with device/IP/location), not historical login events.

## Manage Sessions feature

[app/sessions/page.tsx](app/sessions/page.tsx) and
[app/sessions/SessionsList.tsx](app/sessions/SessionsList.tsx) implement session
listing/revocation using `getActiveSessions` (lists all active sessions, each with its own
`AccessToken`) and `invalidateAccessToken` (revokes a specific session's token).
[app/api/auth/sessions/revoke/route.ts](app/api/auth/sessions/revoke/route.ts) re-fetches
the caller's own active sessions server-side before invalidating a token, so a client can
only revoke a session that's actually theirs — never pass a client-supplied token straight
to `invalidateAccessToken` without that ownership check.
