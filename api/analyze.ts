import type { IncomingMessage, ServerResponse } from 'node:http';
import { runGeminiAnalysis } from '../server/geminiAnalyzer.ts';
import { runRuleBasedAnalysis } from '../server/fallbackAnalyzer.ts';

const MIN_REQUEST_CHARS = 10;
const MAX_REQUEST_CHARS = 15000;
const MAX_BODY_BYTES = 64 * 1024;

// Best-effort in-memory sliding-window rate limiter per instance
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 25;
const rateBuckets = new Map<string, number[]>();

type VercelRequest = IncomingMessage & {
  body?: unknown;
  headers: IncomingMessage['headers'];
};

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.end(JSON.stringify(payload));
}

function getClientIp(req: VercelRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function readJsonBody(req: VercelRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        return Promise.reject(new Error('PAYLOAD_TOO_LARGE'));
      }
      return Promise.resolve(JSON.parse(req.body));
    }
    return Promise.resolve(req.body);
  }

  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];

    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', reject);
  });
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  // Same-origin check (no wildcard CORS)
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      const allowedHosts = host.split(',').map((h) => h.trim());
      if (process.env.APP_URL) {
        try {
          allowedHosts.push(new URL(process.env.APP_URL).host);
        } catch {
          // ignore invalid APP_URL
        }
      }
      if (!allowedHosts.includes(originHost)) {
        sendJson(res, 403, { error: 'Cross-origin request denied.' });
        return;
      }
    } catch {
      sendJson(res, 400, { error: 'Invalid Origin header.' });
      return;
    }
  }

  // Per-IP rate limiting
  const key = getClientIp(req);
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => t > cutoff);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    sendJson(res, 429, {
      error: `Too many analysis requests. Please wait ${retryAfterSec} seconds and try again.`,
    });
    return;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);

  let body: { text?: unknown; mode?: unknown } | undefined;
  try {
    body = (await readJsonBody(req)) as { text?: unknown; mode?: unknown };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'Request payload is too large. Keep client text under 15,000 characters.' });
      return;
    }
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return;
  }

  if (!body || typeof body.text !== 'string') {
    sendJson(res, 400, { error: 'Please paste a client project request to analyze.' });
    return;
  }

  const trimmed = body.text.trim();
  if (trimmed.length === 0) {
    sendJson(res, 400, { error: 'Your request is empty. Paste a client message or click "Load Example" to try one.' });
    return;
  }
  if (trimmed.length < MIN_REQUEST_CHARS) {
    sendJson(res, 400, {
      error: `That message is a bit too short (${trimmed.length} chars). Add at least a full sentence so RVM Solutions can extract requirements accurately.`,
    });
    return;
  }
  if (trimmed.length > MAX_REQUEST_CHARS) {
    sendJson(res, 400, {
      error: `This request exceeds the ${MAX_REQUEST_CHARS.toLocaleString()} character limit (${trimmed.length.toLocaleString()} chars).`,
    });
    return;
  }

  const mode = body.mode === 'rule_based' ? 'rule_based' : 'auto';
  const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim());

  if (mode === 'rule_based') {
    sendJson(res, 200, runRuleBasedAnalysis(trimmed));
    return;
  }

  if (!hasKey) {
    const analysis = runRuleBasedAnalysis(trimmed);
    analysis.fallbackNotice =
      'Completed with the offline rule-based analyzer because no server AI key is configured. All quote checks and vague-term rules ran normally.';
    sendJson(res, 200, analysis);
    return;
  }

  try {
    const analysis = await runGeminiAnalysis(trimmed);
    sendJson(res, 200, analysis);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[RVM Solutions] AI analysis failed, falling back to rule-based engine:', message.slice(0, 120));
    const fallback = runRuleBasedAnalysis(trimmed);
    fallback.fallbackNotice =
      'Live AI analysis was temporarily unavailable, so RVM Solutions completed your review using the deterministic rule-based analyzer.';
    sendJson(res, 200, fallback);
  }
}
