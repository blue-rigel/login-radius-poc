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
| Direct social provider login (e.g. Google) | GET (popup window target, NOT a plain browser redirect) | `https://<app-name>.hub.loginradius.com/RequestHandlor.aspx` | query: `apikey`, `provider` (e.g. `google`), `callback` (our callback URL — required by the endpoint but **not actually used to redirect**, see below), `is_access_token=true` — not a `identity/v2`/`api/v2` REST call, a hosted redirect target. Must be opened via `window.open(url, "childWindow", "menubar=1,resizable=1,width=450,height=450,scrollbars=1")` from a real user gesture — a plain top-level navigation (server 302 or `window.location.href =`) leaves `window.opener` null and crashes on LoginRadius's own `socialauth/validate.sauth` page (`Cannot read properties of null (reading 'postMessage')`), confirmed by direct testing. Tried and confirmed **not** to fix it: adding `same_window=1` (used by mobile WebView SDKs, does not change this page's behavior for a desktop browser). LoginRadius performs the entire Google OAuth handshake itself (per social provider config in its dashboard) and, on success, `validate.sauth` calls `window.opener.postMessage(...)` with the access token — the parent page must listen for a `message` event (origin containing `hub.loginradius.com`) to receive it. The exact `event.data` shape is unconfirmed by any current SDK for this specific endpoint (docs_archived shows a raw token string for a similar flow; a separate iframe-SDK sample shows a JSON-wrapped `{data: {status, data, action}}` shape) — [app/page.tsx](app/page.tsx)'s `extractGoogleToken` handles both defensively and logs the raw payload to the browser console for verification. |
| Get MFA settings / start TOTP enrollment (returns QR code + manual key) by access token | GET | `/identity/v2/auth/account/2fa` | query: `apiKey`, `access_token` — response includes `QRCode`, `ManualEntryCode`, `IsGoogleAuthenticatorVerified`, `IsOTPAuthenticatorVerified` among other MFA method fields. Confirmed via Node.js and Python SDKs (`mfaConfigureByAccessToken` / `mfa_configure_by_access_token`, under the `advanced`/MFA API category — LoginRadius calls this family "2FA" and "MFA" interchangeably in code, there is no separate newer "MFA" path). |
| Verify TOTP authenticator code to confirm enrollment by access token | PUT | `/identity/v2/auth/account/2fa/verification/authenticatorcode` | query: `apiKey`, `access_token`; body: `{ authenticatorCode }` (camelCase per Node SDK sample; PascalCase `AuthenticatorCode` per .NET/Java model classes — same field, casing varies by SDK language, not by environment). Confirmed via Node.js/Python SDKs (`mfaVerifyAuthenticatorCode` / `mfa_verify_authenticator_code`) and cross-checked against the .NET SDK's `MultiFactorAuthModelByAuthenticatorCode` request model. Do not confuse with the sibling **login-challenge** endpoint `identity/v2/auth/login/2fa/verification/authenticatorcode`, which uses `secondfactorauthenticationtoken` instead of `access_token` and is for step-up/login-time MFA, not enrollment. |
| Remove/reset TOTP authenticator by access token | DELETE | `/identity/v2/auth/account/2fa/authenticator` | query: `apiKey`, `access_token`; body: `{ authenticator: true }` — response: `{ IsDeleted: true }`. Confirmed via Node.js/Python SDKs (`mfaResetAuthenticatorByToken` / `mfa_reset_authenticator_by_token`). |

| Complete login for a TOTP-enrolled account (2FA challenge) | PUT | `/identity/v2/auth/login/2fa/verification/authenticatorcode` | query: `apiKey`, `secondfactorauthenticationtoken` (all-lowercase — this exact casing, as a **query param**; the same value arrives from the login response as `SecondFactorAuthenticationToken`, PascalCase, inside a JSON body — same value, different casing depending on context); body: `{ AuthenticatorCode }`. On success returns a real `access_token` (not the placeholder). Confirmed via Node.js/Python/PHP/.NET/Java SDKs. Do not confuse with `identity/v2/auth/account/2fa/verification/authenticatorcode` (by-`access_token`, TOTP **enrollment** confirmation, not login). |

See [lib/loginradius.ts](lib/loginradius.ts) for the implementations
(`getSott`, `loginRadiusRequest`, `getProfileByAccessToken`, `getActiveSessions`,
`invalidateAccessToken`, `buildSocialLoginUrl`, `getMfaSettings`,
`verifyTotpAuthenticatorCode`, `resetTotpAuthenticator`, `verifyLoginTotpCode`).

### Login-time 2FA challenge (important gotcha)

Once an account has TOTP enrolled (via the MFA enrollment flow below) and the LoginRadius
app has MFA enforcement set to **Optional or Mandatory** in the dashboard, `POST
identity/v2/auth/login` **stops returning a plain `access_token`** on success. Instead the
response looks like:

```json
{
  "SecondFactorAuthentication": {
    "SecondFactorAuthenticationToken": "...",
    "QRCode": "...", "ManualEntryCode": "...", "IsGoogleAuthenticatorVerified": true, ...
  },
  "access_token": "00000000-0000-0000-0000-000000000000",
  "expires_in": "0001-01-01T00:00:00"
}
```

`access_token` is present but is an **all-zero placeholder GUID** — checking for the mere
presence of the key is not enough to confirm login succeeded.
[app/api/auth/login/route.ts](app/api/auth/login/route.ts) checks for
`data.SecondFactorAuthentication?.SecondFactorAuthenticationToken` first and returns
`{ secondFactorRequired: true, secondFactorAuthenticationToken }` instead of setting the
auth cookie in that case. [app/auth/email/EmailAuthForm.tsx](app/auth/email/EmailAuthForm.tsx)
then shows a code-entry step that posts to
[app/api/auth/login/2fa/route.ts](app/api/auth/login/2fa/route.ts) (→
`verifyLoginTotpCode`), which completes the login and sets the real access token as the
cookie. **This login-time 2FA UI must exist for any account that completes TOTP enrollment
below** — without it, enrolled accounts get an unusable cookie and are stuck bouncing back
to the login page (this exact regression happened once already).

### Linked social accounts (no dedicated "list" endpoint)

There is **no standalone "Get Linked Accounts" endpoint** in any currently-maintained
LoginRadius SDK — the old `GET identity/v2/auth/socialidentity` ("get social identity") was
removed from every actively-maintained SDK (Node, .NET, Python, HTML5, Ruby-on-Rails, Java)
in SDK v10.0.0, per their CHANGELOGs, and survives only in the deprecated ColdFusion SDK.
Instead, which social providers are linked to an account comes back embedded in the existing
**Get Profile By Access Token** response (`GET /identity/v2/auth/account`, already used by
`getProfileByAccessToken`) as a `ProfileSocial` array (`Provider`, `ProviderId`, etc.) — read
that field rather than adding a new call. [app/profile/page.tsx](app/profile/page.tsx) does
this to render "Linked social accounts."

If unlink support is ever added: `DELETE /identity/v2/auth/socialidentity` (query: `apikey`,
`access_token`; body: `provider`, `providerId`) is confirmed real across Python, Node, PHP,
.NET, Java, Go, iOS, React Native, and HTML5 SDKs — not currently implemented in this codebase.

## MFA (TOTP) enrollment

[app/profile/security/page.tsx](app/profile/security/page.tsx) and
[app/profile/security/TotpEnrollment.tsx](app/profile/security/TotpEnrollment.tsx) implement
TOTP authenticator-app enrollment: fetch current MFA status/QR code
(`GET /api/auth/mfa/totp` → `getMfaSettings`), show the QR code and manual entry key when not
yet enrolled, let the user submit the 6-digit code from their app
(`POST /api/auth/mfa/totp/verify` → `verifyTotpAuthenticatorCode`), and let an enrolled user
remove the authenticator (`POST /api/auth/mfa/totp/reset` → `resetTotpAuthenticator`). This is
enrollment/management only — it does not implement the login-time MFA challenge (a distinct
sibling endpoint family, see table above), so logging in with email/password still does not
prompt for a TOTP code even after enrollment.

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

## Google (social) login

This has to be a **popup + `postMessage`** flow, not a plain redirect — see the endpoint note
above. Concretely:

1. [app/page.tsx](app/page.tsx)'s `handleGoogleLogin` opens a blank named popup
   (`window.open("", "childWindow", ...)`) synchronously on click (required so browsers don't
   block it as an unsolicited popup), then fetches
   [app/api/auth/google/start/route.ts](app/api/auth/google/start/route.ts) — a server route
   that builds the `RequestHandlor.aspx` URL via `buildSocialLoginUrl("google", callbackUrl)`
   in [lib/loginradius.ts](lib/loginradius.ts) (needs the API key, which stays server-side,
   hence the extra round trip instead of building the URL client-side) — and navigates the
   already-open popup to that URL (`popup.location.href = url`).
2. The popup takes the user through Google's consent screen directly (LoginRadius owns the
   registered Google client ID/secret; this app never talks to Google or holds Google
   credentials), then LoginRadius's `validate.sauth` page posts the result back via
   `window.opener.postMessage(...)`.
3. `handleGoogleLogin`'s `message` listener (origin check: contains `hub.loginradius.com`)
   receives the payload, extracts a token via `extractGoogleToken` (handles a few shapes
   defensively, since the exact `event.data` shape isn't SDK-confirmed for this endpoint —
   this end-to-end flow has been confirmed working by live testing, but if it ever needs
   debugging again, temporarily add a `console.log(event.data)` in the `message` handler in
   [app/page.tsx](app/page.tsx) to see the real payload), closes the popup, and POSTs the
   token to [app/api/auth/google/callback/route.ts](app/api/auth/google/callback/route.ts).
4. That route validates the token via `getProfileByAccessToken` and, on success, sets it as
   the `lr_access_token` cookie — same session model as the email/password flow, since this
   is a normal LoginRadius access token, not an intermediate code.

This is distinct from LoginRadius's "Native Social Login" (`api/v2/access_token/google`),
which requires the app to obtain a Google access token directly from Google client-side and
POST it to LoginRadius for exchange. That pattern was deliberately **not** used here — the
app is meant to talk to LoginRadius only, never to Google.
