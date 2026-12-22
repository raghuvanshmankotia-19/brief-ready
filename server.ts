import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { runGeminiAnalysis } from './server/geminiAnalyzer.ts';
import { runRuleBasedAnalysis } from './server/fallbackAnalyzer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Trust proxy when behind Cloud Run / reverse proxies so rate limiting uses the real client IP
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Input limits
const MIN_REQUEST_CHARS = 10;
const MAX_REQUEST_CHARS = 15000;

// In-memory sliding-window rate limiter (no external DB, zero client text stored)
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 25;
const rateBuckets = new Map<string, number[]>();

function pruneOldBuckets() {
  const cutoff = Date.now() - RATE_WINDOW_MS;
  for (const [ip, timestamps] of rateBuckets.entries()) {
    const active = timestamps.filter((t) => t > cutoff);
    if (active.length === 0) {
      rateBuckets.delete(ip);
    } else {
      rateBuckets.set(ip, active);
    }
  }
}

setInterval(pruneOldBuckets, RATE_WINDOW_MS).unref();

function analyzeRateLimiter(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => t > cutoff);

  if (timestamps.length >= RATE_MAX_REQUESTS) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      error: `Too many analysis requests. Please wait ${retryAfterSec} seconds and try again.`,
    });
    return;
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  next();
}

// Security headers (kept compatible with Vite dev mode and AI Studio preview iframe)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  if (IS_PROD) {
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
    );
  }
  next();
});

// Strict same-origin check for API mutations (no wildcard CORS)
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');

  if (req.method === 'POST') {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        const allowedHosts = host.split(',').map((h) => h.trim());
        const appUrl = process.env.APP_URL;
        if (appUrl) {
          try {
            allowedHosts.push(new URL(appUrl).host);
          } catch {
            // ignore invalid APP_URL
          }
        }
        if (!allowedHosts.includes(originHost)) {
          res.status(403).json({ error: 'Cross-origin request denied.' });
          return;
        }
      } catch {
        res.status(400).json({ error: 'Invalid Origin header.' });
        return;
      }
    }
  }
  next();
});

app.use(express.json({ limit: '64kb', strict: true }));

// Malformed JSON handler
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload is too large. Please keep client text under 15,000 characters.' });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
  next(err);
});

// Minimal health endpoint (never exposes secrets, keys, or env values)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    fallbackAvailable: true,
  });
});

// Main brief analysis endpoint — zero persistent storage, zero logging of client messages
app.post('/api/analyze', analyzeRateLimiter, async (req: Request, res: Response) => {
  const body = req.body as { text?: unknown; mode?: unknown } | undefined;

  if (!body || typeof body.text !== 'string') {
    res.status(400).json({ error: 'Please paste a client project request to analyze.' });
    return;
  }

  const trimmed = body.text.trim();

  if (trimmed.length === 0) {
    res.status(400).json({ error: 'Your request is empty. Paste a client message or click "Load Example" to try one.' });
    return;
  }

  if (trimmed.length < MIN_REQUEST_CHARS) {
    res.status(400).json({
      error: `That message is a bit too short (${trimmed.length} chars). Add at least a full sentence so RVM Solutions can extract requirements accurately.`,
    });
    return;
  }

  if (trimmed.length > MAX_REQUEST_CHARS) {
    res.status(400).json({
      error: `This request exceeds the ${MAX_REQUEST_CHARS.toLocaleString()} character limit (${trimmed.length.toLocaleString()} chars). Please trim repeated threads or analyze one message at a time.`,
    });
    return;
  }

  const mode = body.mode === 'rule_based' ? 'rule_based' : 'auto';
  const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim());

  if (mode === 'rule_based') {
    const analysis = runRuleBasedAnalysis(trimmed);
    res.json(analysis);
    return;
  }

  if (!hasKey) {
    const analysis = runRuleBasedAnalysis(trimmed);
    analysis.fallbackNotice =
      'Completed with the offline rule-based analyzer because no server AI key is configured. All quote checks and vague-term rules ran normally.';
    res.json(analysis);
    return;
  }

  try {
    const analysis = await runGeminiAnalysis(trimmed);
    res.json(analysis);
  } catch (err) {
    // Do NOT log raw client request text or credentials
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[RVM Solutions] AI analysis failed, falling back to rule-based engine:', message.slice(0, 120));

    const fallback = runRuleBasedAnalysis(trimmed);
    fallback.fallbackNotice =
      'Live AI analysis was temporarily unavailable, so RVM Solutions completed your review using the deterministic rule-based analyzer.';
    res.json(fallback);
  }
});

// Unknown API route 404
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { dotfiles: 'deny' }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RVM Solutions server running on http://localhost:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RVM Solutions server:', err);
  process.exit(1);
});
