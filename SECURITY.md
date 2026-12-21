# Security Policy & Architecture

BriefReady is built with a strict server-side trust boundary so that no credentials, API keys, or private configuration are ever exposed to users or public GitHub visitors.

## 1. Secret Management
- All private credentials (e.g., `GEMINI_API_KEY`) live solely in server-side environment variables (`process.env`).
- `.env`, `.env.*`, `*.pem`, `*.key`, `credentials.json`, and similar secret files are excluded via `.gitignore`. Only `.env.example` (containing empty placeholder names) is committed.
- No secret is prefixed with `VITE_`, so Vite never bundles credentials into `dist/`.
- No UI form asks users for API keys.

## 2. Browser Inspect / Chrome DevTools Reality
Any web browser must receive HTML, CSS, and client-side JavaScript to render a website, so frontend code is always inspectable in Chrome DevTools. BriefReady stays secure **even under full DevTools inspection** because:
- There are zero hardcoded passwords, tokens, or API keys in frontend source or bundles.
- All AI calls go through `POST /api/analyze` on the Express server.
- All input validation, character limits, rate limits, and quote verification are enforced server-side.

## 3. Request & Output Protections
- **Input Validation:** Strict type checks, `64kb` JSON limit, `10`–`15,000` character bounds, malformed JSON error handling.
- **Rate Limiting:** Sliding-window per-IP throttle on `/api/analyze` (25 requests/minute) with `Retry-After` headers.
- **Same-Origin Enforcement:** `POST /api/*` requests reject mismatched cross-origin `Origin` headers (no wildcard CORS).
- **Security Headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Cache-Control: no-store`, and strict production `Content-Security-Policy`.
- **XSS Prevention:** Original client text and inline highlights render exclusively via safe React text nodes — never `innerHTML` or `dangerouslySetInnerHTML`.
- **Prompt Injection Defense:** Client text is wrapped inside `<client_request>` data delimiters with explicit instructions to treat it strictly as untrusted data.

## 4. Privacy Guarantees
- Client requests are analyzed in memory and never logged to disk or saved in a database.
- Gemini Interactions API calls pass `store: false` so requests are not retained server-side.
