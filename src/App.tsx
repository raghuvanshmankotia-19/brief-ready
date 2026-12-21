import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  FileSearch,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Header } from './components/Header.tsx';
import { ReviewWorkspace } from './components/ReviewWorkspace.tsx';
import { SAMPLE_REQUESTS } from './data/samples.ts';
import type { BriefAnalysis } from './types/brief.ts';

const MAX_CHARS = 15000;
const MIN_CHARS = 10;

export default function App() {
  const [requestText, setRequestText] = useState('');
  const [engineMode, setEngineMode] = useState<'auto' | 'rule_based'>('auto');
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [sampleCursor, setSampleCursor] = useState(0);
  const [analysis, setAnalysis] = useState<BriefAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { aiConfigured?: boolean } | null) => {
        if (active && data && typeof data.aiConfigured === 'boolean') {
          setAiAvailable(data.aiConfigured);
        }
      })
      .catch(() => {
        // Keep silent; rule-based fallback handles analysis safely
      });
    return () => {
      active = false;
    };
  }, []);

  async function runAnalysis(textToAnalyze: string, modeOverride?: 'auto' | 'rule_based') {
    const trimmed = textToAnalyze.trim();
    setErrorMessage(null);

    if (trimmed.length === 0) {
      setErrorMessage('Please paste a client project request first, or click "Load Example" to try a sample.');
      textareaRef.current?.focus();
      return;
    }

    if (trimmed.length < MIN_CHARS) {
      setErrorMessage(`That message is too short (${trimmed.length} characters). Paste at least one full sentence so BriefReady can review it.`);
      textareaRef.current?.focus();
      return;
    }

    if (trimmed.length > MAX_CHARS) {
      setErrorMessage(`This request is ${trimmed.length.toLocaleString()} characters, which exceeds the ${MAX_CHARS.toLocaleString()}-character limit. Trim earlier email threads and try again.`);
      textareaRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          mode: modeOverride ?? engineMode,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setErrorMessage(
          data?.error || 'Could not analyze this request right now. Please try again.',
        );
        return;
      }

      setAnalysis(data as BriefAnalysis);
      requestAnimationFrame(() => {
        resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } catch {
      setErrorMessage('Network error while contacting the analyzer server. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runAnalysis(requestText);
  }

  function handleLoadNextExample() {
    const sample = SAMPLE_REQUESTS[sampleCursor % SAMPLE_REQUESTS.length];
    setSampleCursor((prev) => prev + 1);
    setRequestText(sample.clientMessage);
    setErrorMessage(null);
    textareaRef.current?.focus();
  }

  function handleLoadSpecificSample(message: string, autoAnalyze: boolean) {
    setRequestText(message);
    setErrorMessage(null);
    document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (autoAnalyze) {
      void runAnalysis(message);
    } else {
      textareaRef.current?.focus();
    }
  }

  function handleReset() {
    setAnalysis(null);
    setRequestText('');
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => textareaRef.current?.focus(), 200);
  }

  function handleHeaderAction() {
    if (analysis) {
      handleReset();
    } else {
      handleLoadNextExample();
      document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const charCount = requestText.length;
  const nearLimit = charCount > MAX_CHARS * 0.85;
  const overLimit = charCount > MAX_CHARS;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header hasResults={Boolean(analysis)} onPrimaryAction={handleHeaderAction} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14 space-y-16">
        {/* Hero & Request Analyzer Workspace */}
        <section id="analyzer" aria-labelledby="hero-heading" className="space-y-8">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-teal-700">
              CodeWarriors India 2026 · Evidence-first brief review
            </p>
            <h1
              id="hero-heading"
              className="font-display mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl [text-wrap:balance]"
            >
              Turn vague requests into clear project briefs.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
              Paste a raw WhatsApp, email, or chat message from a client. BriefReady separates
              confirmed requirements backed by exact quotes, flags vague wording like “modern” or
              “quickly,” highlights missing decisions without inventing facts, and drafts
              prioritized questions you can send back in one click.
            </p>
          </div>

          <form
            onSubmit={handleFormSubmit}
            noValidate
            className="no-print rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label
                htmlFor="client-request-textarea"
                className="font-display text-sm font-bold text-slate-900"
              >
                Client project request
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  overLimit ? 'text-red-700 font-semibold' : nearLimit ? 'text-amber-700' : 'text-slate-500'
                }`}
              >
                {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
              </span>
            </div>

            <textarea
              ref={textareaRef}
              id="client-request-textarea"
              value={requestText}
              onChange={(e) => {
                setRequestText(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              rows={7}
              placeholder='Example: "Hi! We need a modern and clean website for our bakery quickly. It should be simple, mobile-responsive, and include a menu and contact form..."'
              aria-describedby="request-help request-error"
              aria-invalid={Boolean(errorMessage)}
              className={`mt-2.5 w-full resize-y rounded-lg border px-4 py-3 text-[15px] leading-6 text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                errorMessage
                  ? 'border-red-300 bg-red-50/30 focus:border-red-500 focus:ring-red-200'
                  : 'border-slate-300 bg-slate-50/40 focus:border-teal-600 focus:bg-white focus:ring-teal-100'
              }`}
            />

            <p id="request-help" className="mt-2 text-xs text-slate-500">
              Processed on demand in memory — never saved to a database or shared publicly.
            </p>

            {errorMessage && (
              <div
                id="request-error"
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800"
              >
                {errorMessage}
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      Analyze Request
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleLoadNextExample}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  Load Example
                </button>

                {requestText.length > 0 && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setRequestText('');
                      setErrorMessage(null);
                      textareaRef.current?.focus();
                    }}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="analysis-mode" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                  Analysis mode:
                </label>
                <select
                  id="analysis-mode"
                  value={engineMode}
                  onChange={(e) => setEngineMode(e.target.value as 'auto' | 'rule_based')}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
                >
                  <option value="auto">
                    {aiAvailable === false
                      ? 'Rule-Based (No AI key on server)'
                      : 'AI + Quote Verifier (Fallback safe)'}
                  </option>
                  <option value="rule_based">Rule-Based Only (Deterministic)</option>
                </select>
              </div>
            </div>
          </form>

          {/* Loading Skeleton */}
          {loading && (
            <div
              aria-live="polite"
              aria-label="Analyzing project request"
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 animate-pulse"
            >
              <div className="h-5 w-48 rounded bg-slate-200" />
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-5 h-56 rounded-lg bg-slate-100" />
                <div className="lg:col-span-7 space-y-3">
                  <div className="h-20 rounded-lg bg-slate-100" />
                  <div className="h-20 rounded-lg bg-slate-100" />
                  <div className="h-12 rounded-lg bg-slate-100" />
                </div>
              </div>
            </div>
          )}

          {/* Results Workspace */}
          <div ref={resultsAnchorRef} className="scroll-mt-20">
            {analysis && !loading && (
              <ReviewWorkspace
                analysis={analysis}
                onChange={setAnalysis}
                onReset={handleReset}
              />
            )}
          </div>
        </section>

        {/* Three Sample Project Requests */}
        <section id="samples" aria-labelledby="samples-heading" className="no-print space-y-6 border-t border-slate-200 pt-12">
          <div className="max-w-2xl">
            <h2 id="samples-heading" className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Sample project requests
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Test BriefReady immediately with three realistic client messages covering vague
              English requests, concrete deadlines and budgets, and mixed English-Hindi (Hinglish)
              messages.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {SAMPLE_REQUESTS.map((sample) => (
              <article
                key={sample.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5"
              >
                <p className="text-xs text-slate-500">{sample.context}</p>
                <h3 className="font-display mt-1 text-base font-bold text-slate-900">
                  {sample.title}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-6 text-slate-600">
                  “{sample.clientMessage}”
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => handleLoadSpecificSample(sample.clientMessage, true)}
                    className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    Analyze sample
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadSpecificSample(sample.clientMessage, false)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Edit first
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" aria-labelledby="how-heading" className="no-print space-y-6 border-t border-slate-200 pt-12">
          <div className="max-w-2xl">
            <h2 id="how-heading" className="font-display text-2xl font-bold tracking-tight text-slate-900">
              How BriefReady prevents scope creep
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Every output is designed around traceability: nothing is marked Confirmed unless the
              exact phrase appears in the client’s message.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <FileSearch className="h-5 w-5 text-teal-700" aria-hidden="true" />
              <h3 className="font-display mt-3 text-base font-bold text-slate-900">
                01. Evidence-first extraction
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Extracts stated goals, deliverables, features, deadlines, budgets, and constraints
                while keeping unstated decisions explicitly marked “To be confirmed.”
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <ShieldCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />
              <h3 className="font-display mt-3 text-base font-bold text-slate-900">
                02. Quote-verification guardrail
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Server-side verification confirms every cited phrase exists verbatim in the
                original request. Unverified claims are automatically downgraded from Confirmed to
                Unclear.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <Sparkles className="h-5 w-5 text-teal-700" aria-hidden="true" />
              <h3 className="font-display mt-3 text-base font-bold text-slate-900">
                03. Rule-based fallback ready
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                When an AI API is unavailable or disabled, the deterministic rule-based analyzer
                handles English and Hinglish vague-term detection without blocking your workflow.
              </p>
            </div>
          </div>
        </section>

        {/* Privacy & Security Transparency */}
        <section id="security" aria-labelledby="security-heading" className="no-print space-y-5 border-t border-slate-200 pt-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-5 w-5 text-teal-700 shrink-0" aria-hidden="true" />
              <div className="space-y-3">
                <h2 id="security-heading" className="font-display text-lg font-bold text-slate-900">
                  Privacy & security architecture
                </h2>
                <p className="text-sm leading-6 text-slate-600 max-w-3xl">
                  Browser HTML, CSS, and JavaScript are always viewable in Chrome DevTools — true
                  security comes from keeping secrets and trust decisions strictly on the server.
                  BriefReady stores zero passwords or API keys in frontend code.
                </p>
                <div className="grid grid-cols-1 gap-x-8 gap-y-2 pt-1 text-sm text-slate-700 sm:grid-cols-2">
                  <p>
                    <span className="font-semibold text-slate-900">Server-only API credentials:</span>{' '}
                    Gemini calls run strictly inside the Express backend proxy.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-900">Zero permanent storage:</span>{' '}
                    Client messages are analyzed in memory and never saved to disk or a database.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-900">Strict validation & rate limits:</span>{' '}
                    Body size caps, character limits, same-origin checks, and per-IP throttling.
                  </p>
                  <p>
                    <span className="font-semibold text-slate-900">Safe rendering:</span>{' '}
                    Highlights render via plain React text nodes with CSP headers and no raw HTML
                    injection.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="font-semibold text-slate-700">BriefReady</strong> · CodeWarriors
            India 2026 (BuildX) · Raghuvansh Mankotia · Central University of Himachal Pradesh
          </p>
          <p>
            Draft output for human review · Server-side Gemini AI with deterministic rule-based
            fallback
          </p>
        </div>
      </footer>
    </div>
  );
}
