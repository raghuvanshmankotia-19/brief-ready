# BriefReady — Turn vague requests into clear project briefs

**CodeWarriors India 2026 (BuildX) — Round 2 Submission**

- **Participant:** Raghuvansh Mankotia (Solo Entry)
- **Institution:** Central University of Himachal Pradesh (B.Tech CSE)
- **Track:** Agentic AI / Full-Stack Product Engineering

---

## Problem Statement

Freelancers, student builders, and small agencies regularly receive informal, vague project requests over WhatsApp, email, or chat (for example: *"Build a modern website quickly"*). They rarely state exact pages, deliverables, budgets, deadlines, or content ownership.

**BriefReady** closes the pre-build clarification gap. Paste one raw client message and instantly get an editable, evidence-backed draft brief that separates:

- **Confirmed** requirements (backed by exact verbatim quotes from the client message)
- **Unclear** details and flagged vague wording (`modern`, `quick`, `simple`, `clean`, `fast`, `user friendly`, `ASAP`, plus common Hinglish terms like `jaldi`, `sasta`, `jaisa`)
- **Missing** decisions explicitly marked `"To be confirmed"` (never invented)
- **Editable Deliverables Checklist**
- **Prioritized Client Clarification Questions** (`Must answer before starting` vs. `Clarify later`)

---

## Key Features

- **Side-by-Side Traceability Review:** Original client message on the left with interactive green/amber inline highlights, synced bidirectionally with the structured, editable brief on the right.
- **Deterministic Quote-Verification Guardrail:** After AI extraction, server-side code checks that every cited `sourceQuote` literally appears verbatim inside the original pasted text (case-insensitive, normalized whitespace). Any paraphrased or unverified claim is automatically downgraded from **Confirmed** to **Unclear** before reaching the UI.
- **Rule-Based Fallback Engine (Zero Key Needed):** Works reliably even without an AI API key or when offline/rate-limited. Users can also toggle **Rule-Based Only (Deterministic)** anytime.
- **Full Editing & Export:** Edit requirement text, reclassify status (`Confirmed` / `Unclear` / `Missing`), add/check/remove deliverables, mark questions resolved with client answers, **Copy Brief**, **Copy Questions**, **Download Brief (`.md`)**, and **Print / PDF**.
- **Zero-Login Privacy:** No login, payments, databases, or chat integrations. Client messages are analyzed in memory and never stored permanently.

---

## Technology Stack & Choice Explanation

This environment runs on a **Node.js + Express + Vite + React + TypeScript** stack rather than Python Flask. To keep deployment clean, fast, and reliable inside this runtime while preserving the exact Round 1 proxy architecture:

| Layer | Technology | Why Chosen |
| :--- | :--- | :--- |
| **Frontend** | React 19 + TypeScript + Tailwind CSS v4 (Vite) | Fast, accessible, responsive UI with safe text rendering (no raw HTML injection). |
| **Backend Proxy** | Node.js + Express (`server.ts`) | Mirrors the Round 1 security proxy design: keeps `GEMINI_API_KEY` server-side only, validates input, enforces rate limiting, sets security headers, and serves both API and production build on one port. |
| **AI Extraction** | `@google/genai` (`gemini-helium`, `store: false`) | Structured JSON schema output with prompt-injection delimiters and zero server-side prompt storage. |
| **Fallback Engine** | Custom TypeScript rule-based analyzer (`server/fallbackAnalyzer.ts`) | Deterministic regex/keyword extraction covering English and light Hinglish vague terms without external dependencies. |

---

## File Structure

```text
├── .env.example              # Safe template showing required env var names (no real keys)
├── .gitignore                # Blocks .env*, private keys, credentials, node_modules, dist
├── SECURITY.md               # Security architecture & DevTools transparency note
├── index.html                # HTML shell, SEO tags, and font imports
├── package.json              # Scripts and dependencies
├── server.ts                 # Hardened Express API proxy, rate limiter, headers & Vite/static host
├── server/
│   ├── geminiAnalyzer.ts     # Server-side Gemini Interactions API wrapper with JSON schema
│   ├── fallbackAnalyzer.ts   # Deterministic rule-based fallback analyzer (English + Hinglish)
│   └── quoteVerifier.ts      # Verbatim quote-verification guardrail & normalizer
├── samples/
│   └── sample_requests.json  # 3 sample client requests + expected analysis output
└── src/
    ├── App.tsx               # Home workspace, analyzer form, samples, how it works & privacy section
    ├── index.css             # Tailwind v4 tokens, reduced-motion, and print styles
    ├── data/
    │   └── samples.ts        # Frontend sample definitions
    ├── types/
    │   └── brief.ts          # Shared TypeScript interfaces
    ├── utils/
    │   └── exportBrief.ts    # Markdown brief export, WhatsApp-ready question formatter & clipboard helper
    └── components/
        ├── Header.tsx        # Responsive 3-zone top navigation
        ├── SourceViewer.tsx  # Interactive inline quote highlighter (safe React nodes only)
        └── ReviewWorkspace.tsx # Editable results view (Confirmed/Unclear/Missing, checklist, questions)
```

---

## Setup & Run Locally

### 1. Prerequisites
- Node.js 20+ (Node 22 recommended)
- npm

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables (Optional)
BriefReady works out of the box using the **rule-based analyzer** even without an API key. To enable live Gemini AI analysis on the server:

```bash
cp .env.example .env
```

Set `GEMINI_API_KEY` inside your local `.env` (never commit `.env` to GitHub):

```env
GEMINI_API_KEY="your_server_side_gemini_api_key"
APP_URL="http://localhost:3000"
```

### 4. Run in Development
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Build & Run in Production
```bash
npm run build
NODE_ENV=production npm start
```

---

## Security & Privacy Summary

See [SECURITY.md](./SECURITY.md) for full details. Key protections:

- **No Secrets in Frontend Code or GitHub:** `GEMINI_API_KEY` is read exclusively inside `server/geminiAnalyzer.ts` via `process.env`. It is never prefixed with `VITE_`, never bundled into `dist/`, and never returned by `/api/health`.
- **Honest Note About Browser Inspect (Chrome DevTools):** In every web application, HTML, CSS, and client-side JavaScript delivered to the browser are inspectable in DevTools. True security comes from keeping **all private API keys, server logic, rate limits, and trust checks strictly on the server** — so inspecting the page reveals zero credentials or exploitable secrets.
- **No Raw HTML Injection:** Client messages and highlighted quotes render strictly through React text nodes (no `dangerouslySetInnerHTML`, `innerHTML`, or `document.write`).
- **Hardened API Routes:** Strict payload size cap (`64kb`), character limits (`10`–`15,000`), same-origin POST checks, per-IP sliding-window rate limiting (`25 req/min`), `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and production CSP headers.
- **Zero Persistent Storage:** Client messages are processed in memory and never logged to console or saved to a database. Gemini API calls pass `store: false`.

---

## Sample Project Requests & Expected Analysis

Also stored as structured JSON in [`samples/sample_requests.json`](./samples/sample_requests.json).

### Sample 1 — Local Bakery Website
> "Hi! We need a modern and clean website for our local bakery quickly. It should be simple, mobile-responsive, and user friendly so local customers can browse our menu, see photos of custom cakes, and send inquiries using a contact form or WhatsApp button. We already have a logo and some cake photos, maybe we can add online payments later if needed."

- **Confirmed:** Website build, digital menu, photo showcase, mobile-responsive design, contact form, WhatsApp button, client-supplied logo and cake photos.
- **Unclear / Vague Terms:** `"modern"`, `"clean"`, `"quickly"`, `"simple"`, `"user friendly"`, tentative `"maybe we can add online payments later"`.
- **Missing ("To be confirmed"):** Target deadline, budget range, exact page count, copywriting ownership, domain/hosting, approval & revisions.

### Sample 2 — Dental Clinic Booking Site
> "Hello, we run a family dental clinic and want a 5-page website with appointment booking, Google Maps location, and patient reviews. It needs to look professional and fast for patients on mobile. Our budget is around ₹35,000 and we would like to launch by May 15, 2026. Please include email reminders for booked appointments and make it easy for our receptionist to update doctor timings."

- **Confirmed:** 5-page website, appointment booking, Google Maps location, patient reviews, budget `₹35,000`, deadline `by May 15, 2026`, email reminders, content editing/admin need.
- **Unclear / Vague Terms:** `"professional"`, `"fast"`, `"easy"`, CMS/admin workflow scope.
- **Missing ("To be confirmed"):** Exact list of all 5 pages, content & photo ownership, domain/hosting/email provider, revision limit.

### Sample 3 — Startup Landing Page (Hinglish)
> "Bhai ek simple landing page chahiye hamare college startup ke liye, jaldi launch karna hai ASAP. Look Stripe jaisa modern aur clean hona chahiye with waitlist signup form, testimonials, and FAQ section. Budget sasta rakho yaar, not too expensive, and maybe Hindi + English dono languages me content chahiye. Baaki details call pe discuss karenge."

- **Confirmed:** Landing page, waitlist signup form, testimonials, bilingual language requirement mentioned.
- **Unclear / Vague Terms:** `"simple"`, `"jaldi"`, `"ASAP"`, `"modern"`, `"clean"`, `"Stripe jaisa"`, `"sasta"`, `"not too expensive"`, tentative `"maybe Hindi + English"`.
- **Missing ("To be confirmed"):** Exact calendar launch date, numeric budget range, content/translation ownership, domain & hosting.

---

## Deployment & Sharing a Working URL

### Option A: Deploy from AI Studio / Cloud Run
1. Add `GEMINI_API_KEY` in the **Secrets / Environment Variables** panel (optional — fallback works without it).
2. Publish/Deploy directly from the workspace to get a public HTTPS URL.

### Option B: Deploy to Render / Railway / Fly.io
1. Push this repository to GitHub (confirm `.env` is NOT committed).
2. Create a new **Web Service** connected to the repo.
3. Build command: `npm install && npm run build`
4. Start command: `NODE_ENV=production npm start`
5. Set environment variable `GEMINI_API_KEY` in the host dashboard (do NOT put it in code).
6. Share the generated HTTPS URL in your submission form.

---

## AI Disclosure

BriefReady uses Google's Gemini API (`gemini-helium`) **server-side only** via `@google/genai` when configured, paired with a deterministic quote-verification guardrail and a rule-based fallback engine. All outputs are presented as editable drafts for human review before being sent to any client.
