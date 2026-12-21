import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardList,
  FilePlus2,
  FileSearch,
  FileText,
  Layers,
  Loader2,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ClientGuideModal } from './components/ClientGuideModal.tsx';
import { Header } from './components/Header.tsx';
import { QuickValidationModal } from './components/QuickValidationModal.tsx';
import { ReviewWorkspace } from './components/ReviewWorkspace.tsx';
import { SAMPLE_REQUESTS } from './data/samples.ts';
import type { BriefAnalysis } from './types/brief.ts';

const MAX_CHARS = 15000;
const MIN_CHARS = 10;
const HERO_WORKSPACE_IMG = '/src/assets/images/briefready_editorial_workspace_1797866148777.jpg';

interface ReadinessCheck {
  label: string;
  present: boolean;
  hint: string;
}

function computeLiveReadiness(text: string): ReadinessCheck[] {
  const lower = text.toLowerCase();
  return [
    {
      label: 'Project type / deliverable',
      present: /\b(website|site|landing\s+page|app|store|e-?commerce|dashboard|logo|redesign|portal|menu)\b/i.test(lower),
      hint: 'e.g., 5-page website, mobile app',
    },
    {
      label: 'Goal or outcome',
      present: /\b(goal|so\s+(?:customers|clients|patients|users)|increase|grow|collect|booking|inquir|sell|orders?|launch)\b/i.test(lower),
      hint: 'e.g., accept bookings online',
    },
    {
      label: 'Target deadline',
      present: /\b(by\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d|next|this)|within\s+\d+|in\s+\d+\s+(?:day|week|month)|deadline)\b/i.test(lower),
      hint: 'e.g., by May 15, 2026',
    },
    {
      label: 'Budget figure',
      present: /(?:(?:\$|₹|rs\.?|inr|usd|eur|£|€)\s?\d|\d+\s?(?:k|lakh|thousand)\b)/i.test(lower),
      hint: 'e.g., ₹35,000',
    },
    {
      label: 'Content / assets',
      present: /\b(logo|photos?|images?|copy|content|text|branding|already\s+have)\b/i.test(lower),
      hint: 'e.g., we have logo & photos',
    },
    {
      label: 'Audience / users',
      present: /\b(customers|patients|students|families|clients|users|local|shoppers|members|tourists|startup)\b/i.test(lower),
      hint: 'e.g., local mobile shoppers',
    },
  ];
}

export default function App() {
  const [requestText, setRequestText] = useState('');
  const [engineMode, setEngineMode] = useState<'auto' | 'rule_based'>('auto');
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [sampleCursor, setSampleCursor] = useState(0);
  const [analysis, setAnalysis] = useState<BriefAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [heroPreviewMode, setHeroPreviewMode] = useState<'verified' | 'raw'>('verified');
  const [heroImgError, setHeroImgError] = useState(false);

  const [guideOpen, setGuideOpen] = useState(false);
  const [guideInitialTab, setGuideInitialTab] = useState<'guide' | 'builder'>('guide');
  const [validationModalOpen, setValidationModalOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);

  const readiness = useMemo(() => computeLiveReadiness(requestText), [requestText]);
  const readinessCount = readiness.filter((r) => r.present).length;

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
        // Silent; rule-based fallback handles analysis safely
      });
    return () => {
      active = false;
    };
  }, []);

  async function runAnalysis(textToAnalyze: string, modeOverride?: 'auto' | 'rule_based') {
    const trimmed = textToAnalyze.trim();
    setErrorMessage(null);

    if (trimmed.length === 0) {
      const msg =
        'Your request box is empty. Paste a client message, choose a sample request, or open the Request Builder to fill in details step by step.';
      setErrorMessage(msg);
      setValidationModalOpen(true);
      return;
    }

    if (trimmed.length < MIN_CHARS) {
      const msg = `That message is too short (${trimmed.length} characters). Add at least one clear sentence describing what the client needs.`;
      setErrorMessage(msg);
      setValidationModalOpen(true);
      return;
    }

    if (trimmed.length > MAX_CHARS) {
      setErrorMessage(
        `This request is ${trimmed.length.toLocaleString()} characters, which exceeds the ${MAX_CHARS.toLocaleString()}-character limit. Trim earlier email threads and try again.`,
      );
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
      setErrorMessage(
        'Network error while contacting the analyzer server. Please check your connection and try again.',
      );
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
    document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => textareaRef.current?.focus(), 180);
  }

  function handleLoadSpecificSample(message: string, autoAnalyze: boolean) {
    setRequestText(message);
    setErrorMessage(null);
    document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (autoAnalyze) {
      void runAnalysis(message);
    } else {
      setTimeout(() => textareaRef.current?.focus(), 180);
    }
  }

  function handleReset() {
    setAnalysis(null);
    setRequestText('');
    setErrorMessage(null);
    document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => textareaRef.current?.focus(), 200);
  }

  function handleHeaderAction() {
    if (analysis) {
      handleReset();
    } else {
      handleLoadNextExample();
    }
  }

  function openGuide(tab: 'guide' | 'builder') {
    setGuideInitialTab(tab);
    setGuideOpen(true);
  }

  const charCount = requestText.length;
  const nearLimit = charCount > MAX_CHARS * 0.85;
  const overLimit = charCount > MAX_CHARS;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900 scroll-mt-28">
      <Header hasResults={Boolean(analysis)} onPrimaryAction={handleHeaderAction} />

      <main className="flex-1">
        {/* Hero Band */}
        <section className="no-print hero-grid-surface border-b border-slate-200">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
              <div className="flex flex-col justify-center lg:col-span-7">
                <p className="text-sm font-semibold text-teal-800">
                  Evidence-first project brief review for freelancers and small teams
                </p>
                <h1
                  id="hero-heading"
                  className="font-display mt-3 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08] [text-wrap:balance]"
                >
                  Turn vague requests into clear project briefs.
                </h1>
                <p className="mt-5 max-w-2xl text-base sm:text-lg leading-8 text-slate-700">
                  Stop guessing deadlines, pages, and budgets from messy WhatsApp messages.
                  BriefReady extracts verified requirements, flags vague wording, lists missing
                  decisions as “To be confirmed,” and drafts ready-to-send reply emails.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <a
                    href="#analyzer"
                    className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-slate-950 px-6 py-3 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 whitespace-nowrap"
                  >
                    Start Brief Review
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={handleLoadNextExample}
                    className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 whitespace-nowrap"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Load Example
                  </button>

                  <button
                    type="button"
                    onClick={() => openGuide('guide')}
                    className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-[15px] font-semibold text-slate-900 shadow-xs transition-colors hover:bg-slate-100 whitespace-nowrap"
                  >
                    <BookOpen className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    What to Include
                  </button>
                </div>

                <dl className="mt-9 grid grid-cols-1 gap-4 border-t border-slate-300/80 pt-6 sm:grid-cols-3 max-w-xl">
                  <div>
                    <dt className="text-sm text-slate-600">Quote checks</dt>
                    <dd className="font-display mt-0.5 text-base font-bold text-slate-950">
                      100% Verbatim
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-slate-600">Offline mode</dt>
                    <dd className="font-display mt-0.5 text-base font-bold text-slate-950">
                      Rule-Based Ready
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-slate-600">Data privacy</dt>
                    <dd className="font-display mt-0.5 text-base font-bold text-slate-950">
                      Zero Storage
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Interactive Before / After Preview Card */}
              <div className="lg:col-span-5 flex">
                <div className="elevated-card flex w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-5 py-3.5">
                    <span className="font-display text-sm font-bold text-white">
                      Example Preview
                    </span>
                    <div className="flex items-center gap-1 rounded-lg bg-white/10 p-1">
                      <button
                        type="button"
                        onClick={() => setHeroPreviewMode('raw')}
                        className={`min-h-[34px] rounded-md px-3 py-1 text-xs sm:text-sm font-semibold transition-colors ${
                          heroPreviewMode === 'raw'
                            ? 'bg-white text-slate-950'
                            : 'text-slate-200 hover:text-white'
                        }`}
                      >
                        Raw Message
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroPreviewMode('verified')}
                        className={`min-h-[34px] rounded-md px-3 py-1 text-xs sm:text-sm font-semibold transition-colors ${
                          heroPreviewMode === 'verified'
                            ? 'bg-teal-500 text-slate-950'
                            : 'text-slate-200 hover:text-white'
                        }`}
                      >
                        Verified Brief
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                    {heroPreviewMode === 'raw' ? (
                      <div className="space-y-3">
                        <p className="text-sm font-medium text-slate-700">
                          Typical WhatsApp message from a client:
                        </p>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-base leading-7 text-slate-900">
                          “Hi! We need a{' '}
                          <span className="rounded bg-amber-100 px-1 text-amber-950 underline decoration-amber-700 decoration-wavy underline-offset-4">
                            modern
                          </span>{' '}
                          website for our bakery{' '}
                          <span className="rounded bg-amber-100 px-1 text-amber-950 underline decoration-amber-700 decoration-wavy underline-offset-4">
                            quickly
                          </span>
                          . It should be simple with a{' '}
                          <span className="rounded bg-emerald-100 px-1 text-emerald-950">
                            menu
                          </span>{' '}
                          and{' '}
                          <span className="rounded bg-emerald-100 px-1 text-emerald-950">
                            WhatsApp button
                          </span>
                          . Maybe online payments later.”
                        </div>
                        <p className="text-sm leading-6 text-slate-600">
                          No budget, no deadline, no page count, and vague wording hidden in one short message.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5">
                          <p className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                            Confirmed (Quote verified)
                          </p>
                          <p className="mt-1 text-sm leading-6 text-emerald-950">
                            Digital menu & WhatsApp button
                          </p>
                        </div>

                        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5">
                          <p className="flex items-center gap-2 text-sm font-bold text-amber-900">
                            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
                            Unclear / Vague Terms
                          </p>
                          <p className="mt-1 text-sm leading-6 text-amber-950">
                            “modern”, “quickly”, “simple” + tentative payments
                          </p>
                        </div>

                        <div className="rounded-xl border border-red-200 bg-red-50/80 p-3.5">
                          <p className="flex items-center gap-2 text-sm font-bold text-red-900">
                            <XCircle className="h-4 w-4 text-red-700 shrink-0" aria-hidden="true" />
                            Missing — To be confirmed
                          </p>
                          <p className="mt-1 text-sm leading-6 text-red-950">
                            Deadline · Budget · Page count · Copy owner
                          </p>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleLoadSpecificSample(SAMPLE_REQUESTS[0].clientMessage, true)}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-100"
                    >
                      Run this bakery sample
                      <ArrowRight className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Analyzer Workspace */}
        <section
          id="analyzer"
          aria-labelledby="workspace-heading"
          className="scroll-mt-28 mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 space-y-10"
        >
          <form
            onSubmit={handleFormSubmit}
            noValidate
            className="no-print elevated-card overflow-hidden rounded-2xl border border-slate-200 bg-white"
          >
            <div className="flex flex-col gap-4 border-b border-slate-800 bg-slate-950 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2
                  id="workspace-heading"
                  className="font-display text-lg sm:text-xl font-bold text-white"
                >
                  Client Request Analyzer
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Paste any message below, load a sample, or open the step-by-step builder.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleLoadNextExample}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-500 whitespace-nowrap shrink-0"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Load Sample
                </button>
                <button
                  type="button"
                  onClick={() => openGuide('builder')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
                >
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                  Request Builder
                </button>
                {(requestText.length > 0 || analysis) && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
                  >
                    <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                    New Request
                  </button>
                )}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-800">Quick fill:</span>
                  {SAMPLE_REQUESTS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleLoadSpecificSample(sample.clientMessage, false)}
                      className="min-h-[40px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-teal-500 hover:bg-teal-50 hover:text-teal-950 whitespace-nowrap shrink-0"
                    >
                      {sample.title}
                    </button>
                  ))}
                </div>
                <span
                  className={`font-mono text-sm tabular-nums ${
                    overLimit
                      ? 'text-red-700 font-bold'
                      : nearLimit
                        ? 'text-amber-800 font-semibold'
                        : 'text-slate-600'
                  }`}
                >
                  {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
                </span>
              </div>

              <label htmlFor="client-request-textarea" className="sr-only">
                Paste client project request
              </label>
              <textarea
                ref={textareaRef}
                id="client-request-textarea"
                value={requestText}
                onChange={(e) => {
                  setRequestText(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                rows={7}
                placeholder='Paste a WhatsApp message, email, or rough client note here...&#10;&#10;Example: "Hi! We need a modern and clean website for our bakery quickly. It should be mobile-responsive with our menu, cake gallery, and a WhatsApp button..."'
                aria-describedby="request-readiness request-error"
                aria-invalid={Boolean(errorMessage)}
                className={`w-full resize-y rounded-xl border px-4 py-4 text-base leading-7 text-slate-950 placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2 ${
                  errorMessage
                    ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200'
                    : 'border-slate-300 bg-slate-50/50 focus:border-teal-600 focus:bg-white focus:ring-teal-100'
                }`}
              />

              {/* Live Pre-Analysis Detail Check */}
              <div
                id="request-readiness"
                className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    Pre-analysis detail check
                    <span className="ml-2 font-mono font-semibold tabular-nums text-teal-800">
                      {readinessCount}/6 essentials spotted
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => openGuide('guide')}
                    className="text-sm font-semibold text-teal-800 hover:underline underline-offset-4"
                  >
                    Why do these 6 matter?
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {readiness.map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                        item.present
                          ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {item.present ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold leading-snug">{item.label}</p>
                        {!item.present && (
                          <p className="mt-0.5 text-xs sm:text-sm text-slate-600">{item.hint}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {errorMessage && (
                <div
                  id="request-error"
                  role="alert"
                  className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm sm:text-base font-medium text-red-900"
                >
                  {errorMessage}
                </div>
              )}

              {/* Large, Clear Primary Action Buttons */}
              <div className="flex flex-col gap-4 pt-1 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-teal-700 px-7 py-3 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60 whitespace-nowrap"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        Analyzing Request...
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
                    className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-teal-400 bg-teal-50 px-5 py-3 text-[15px] font-semibold text-teal-950 transition-colors hover:bg-teal-100 disabled:opacity-60 whitespace-nowrap"
                  >
                    <FileText className="h-4 w-4 text-teal-800" aria-hidden="true" />
                    Load Example
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => openGuide('guide')}
                    className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-[15px] font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap"
                  >
                    <BookOpen className="h-4 w-4 text-slate-700" aria-hidden="true" />
                    Guide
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
                      className="min-h-[50px] rounded-xl px-4 py-3 text-[15px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 whitespace-nowrap"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label htmlFor="analysis-mode" className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                    Mode:
                  </label>
                  <select
                    id="analysis-mode"
                    value={engineMode}
                    onChange={(e) => setEngineMode(e.target.value as 'auto' | 'rule_based')}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="auto">
                      {aiAvailable === false
                        ? 'Rule-Based (No server key)'
                        : 'Server Analyzer (Fallback safe)'}
                    </option>
                    <option value="rule_based">Rule-Based Only (Offline)</option>
                  </select>
                </div>
              </div>
            </div>
          </form>

          {loading && (
            <div
              aria-live="polite"
              aria-label="Analyzing project request"
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 animate-pulse"
            >
              <div className="h-7 w-64 rounded bg-slate-200" />
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-5 h-60 rounded-xl bg-slate-100" />
                <div className="lg:col-span-7 space-y-3">
                  <div className="h-24 rounded-xl bg-slate-100" />
                  <div className="h-24 rounded-xl bg-slate-100" />
                  <div className="h-14 rounded-xl bg-slate-100" />
                </div>
              </div>
            </div>
          )}

          <div ref={resultsAnchorRef} className="scroll-mt-28">
            {analysis && !loading && (
              <ReviewWorkspace
                analysis={analysis}
                onChange={setAnalysis}
                onReset={handleReset}
              />
            )}
          </div>
        </section>

        {/* High-Contrast Dark Section: How It Works */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="no-print scroll-mt-28 bg-slate-950 text-white"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 space-y-12">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
              <div className="space-y-5 lg:col-span-6">
                <p className="text-sm font-semibold text-teal-400">
                  Built for accuracy, not guesswork
                </p>
                <h2
                  id="how-heading"
                  className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl [text-wrap:balance]"
                >
                  Every Confirmed item must prove itself against the source message.
                </h2>
                <p className="text-base leading-7 text-slate-200 max-w-xl">
                  BriefReady pairs structured extraction with a strict quote verifier that moves any
                  paraphrased or unverified claim from Confirmed to Unclear automatically.
                </p>

                <div className="grid grid-cols-1 gap-3.5 pt-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-4">
                    <p className="text-sm font-bold text-emerald-300">Verbatim match kept</p>
                    <p className="mt-1.5 text-sm leading-6 text-slate-100">
                      “budget is around ₹35,000” appears literally → stays{' '}
                      <strong className="text-white">Confirmed</strong>.
                    </p>
                  </div>
                  <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-4">
                    <p className="text-sm font-bold text-amber-300">Paraphrase downgraded</p>
                    <p className="mt-1.5 text-sm leading-6 text-slate-100">
                      Guessed “Launch next Friday” with no exact match → moved to{' '}
                      <strong className="text-white">Unclear</strong>.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl">
                  {!heroImgError ? (
                    <img
                      src={HERO_WORKSPACE_IMG}
                      alt="Structured wireframe briefs and design workspace on a deep navy matte desk"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgError(true)}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  ) : (
                    <div className="aspect-[16/10] w-full bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 flex items-center justify-center p-8 text-center">
                      <div>
                        <ShieldCheck className="mx-auto h-10 w-10 text-teal-400" aria-hidden="true" />
                        <p className="font-display mt-3 text-lg font-bold text-white">
                          BriefReady Review Studio
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="border-t border-white/10 px-5 py-3.5 text-sm text-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <span>From raw WhatsApp chats to clear briefs in under 2 minutes.</span>
                    <span className="font-mono text-teal-400 font-semibold whitespace-nowrap shrink-0">
                      Quote-Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 border-t border-white/15 pt-10 md:grid-cols-3">
              <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-6">
                <FileSearch className="h-6 w-6 text-teal-400" aria-hidden="true" />
                <h3 className="font-display mt-3 text-lg font-bold text-white">
                  01. Evidence-first extraction
                </h3>
                <p className="mt-2 text-sm sm:text-base leading-6 text-slate-200">
                  Separates goals, deliverables, features, deadlines, budgets, and constraints while
                  leaving missing items marked “To be confirmed.”
                </p>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-6">
                <ShieldCheck className="h-6 w-6 text-teal-400" aria-hidden="true" />
                <h3 className="font-display mt-3 text-lg font-bold text-white">
                  02. Server-side quote check
                </h3>
                <p className="mt-2 text-sm sm:text-base leading-6 text-slate-200">
                  Checks that every cited phrase appears literally inside the client request before
                  showing it as Confirmed.
                </p>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-6">
                <Layers className="h-6 w-6 text-teal-400" aria-hidden="true" />
                <h3 className="font-display mt-3 text-lg font-bold text-white">
                  03. Deterministic fallback safety
                </h3>
                <p className="mt-2 text-sm sm:text-base leading-6 text-slate-200">
                  Works even without an external key or internet API access, detecting English and
                  Hinglish vague terms reliably.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Sample Project Requests */}
        <section
          id="samples"
          aria-labelledby="samples-heading"
          className="no-print scroll-mt-28 mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 space-y-8"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2
                id="samples-heading"
                className="font-display text-3xl font-extrabold tracking-tight text-slate-950"
              >
                Try real client message samples
              </h2>
              <p className="mt-2 text-base leading-7 text-slate-700">
                Test vague English requests, concrete budgets and dates, and mixed English-Hindi
                (Hinglish) startup chats in one tap.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openGuide('builder')}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-xs transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <ClipboardList className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Build custom request
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {SAMPLE_REQUESTS.map((sample) => (
              <article
                key={sample.id}
                className="elevated-card flex flex-col rounded-2xl border border-slate-200 bg-white p-6"
              >
                <p className="text-sm font-semibold text-teal-800">{sample.context}</p>
                <h3 className="font-display mt-1.5 text-xl font-bold text-slate-950">
                  {sample.title}
                </h3>
                <p className="mt-3 flex-1 text-base leading-7 text-slate-700">
                  “{sample.clientMessage}”
                </p>

                <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-200 pt-4 text-sm">
                  <div>
                    <dt className="text-emerald-900 font-semibold">Confirmed</dt>
                    <dd className="font-mono text-lg font-bold tabular-nums text-slate-950">
                      {sample.expectedHighlights.confirmed.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-amber-900 font-semibold">Unclear</dt>
                    <dd className="font-mono text-lg font-bold tabular-nums text-slate-950">
                      {sample.expectedHighlights.unclear.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-red-900 font-semibold">Missing</dt>
                    <dd className="font-mono text-lg font-bold tabular-nums text-slate-950">
                      {sample.expectedHighlights.missing.length}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleLoadSpecificSample(sample.clientMessage, true)}
                    className="min-h-[46px] flex-1 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
                  >
                    Analyze sample
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadSpecificSample(sample.clientMessage, false)}
                    className="min-h-[46px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    Load & Edit
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Security & Privacy Band */}
        <section
          id="security"
          aria-labelledby="security-heading"
          className="no-print scroll-mt-28 border-t border-slate-200 bg-white"
        >
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <Lock className="h-6 w-6 text-teal-700" aria-hidden="true" />
                <h2
                  id="security-heading"
                  className="font-display mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950"
                >
                  Security-first & private by design
                </h2>
                <p className="mt-3 text-base leading-7 text-slate-700">
                  Browser HTML, CSS, and JavaScript are always visible in DevTools. True security
                  keeps every key, trust rule, and validation boundary strictly on the server — so
                  nothing private ever reaches the browser or GitHub.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="font-display text-base font-bold text-slate-950">
                    Server-only API keys
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-700">
                    All external requests run strictly inside the Express backend. Zero secrets are
                    ever exposed to browser code or build bundles.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="font-display text-base font-bold text-slate-950">
                    Zero persistent storage
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-700">
                    Client text is processed in memory with zero retention, no database, no login
                    tracking, and no request body logging.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="font-display text-base font-bold text-slate-950">
                    Validation & rate limiting
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-700">
                    64KB body caps, 10–15,000 char checks, same-origin enforcement, and per-IP
                    throttling protect the backend.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="font-display text-base font-bold text-slate-950">
                    XSS-safe React rendering
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-700">
                    Highlighted quotes use plain React text nodes with strict CSP headers and zero
                    raw HTML injection.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-slate-800 bg-slate-950 text-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-sm">
              <p className="font-display text-xl font-extrabold tracking-tight text-white">
                Brief<span className="text-teal-400">Ready</span>
              </p>
              <p className="mt-2.5 text-sm leading-6 text-slate-300">
                CodeWarriors India 2026 (BuildX) — Round 2 Submission by{' '}
                <strong className="text-white">Raghuvansh Mankotia</strong> (Solo), Central
                University of Himachal Pradesh.
              </p>
            </div>

            <div className="flex flex-wrap gap-10 text-sm">
              <div className="space-y-2.5">
                <p className="font-bold text-white">Workspace</p>
                <div className="flex flex-col gap-2 text-slate-300">
                  <a href="#top" className="hover:text-white transition-colors">
                    Home
                  </a>
                  <a href="#analyzer" className="hover:text-white transition-colors">
                    Analyze Request
                  </a>
                  <a href="#samples" className="hover:text-white transition-colors">
                    Sample Requests
                  </a>
                </div>
              </div>
              <div className="space-y-2.5">
                <p className="font-bold text-white">Resources</p>
                <div className="flex flex-col gap-2 text-slate-300">
                  <a href="#how-it-works" className="hover:text-white transition-colors">
                    How It Works
                  </a>
                  <a href="#security" className="hover:text-white transition-colors">
                    Security & Privacy
                  </a>
                  <button
                    type="button"
                    onClick={() => openGuide('guide')}
                    className="text-left hover:text-white transition-colors"
                  >
                    What to Include Guide
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-white/15 pt-5 text-sm text-slate-400 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>Outputs are editable drafts for human review before sending to clients.</span>
            <span>Server-side analysis with deterministic rule-based fallback</span>
          </div>
        </div>
      </footer>

      <ClientGuideModal
        isOpen={guideOpen}
        initialTab={guideInitialTab}
        onClose={() => setGuideOpen(false)}
        onInsertRequest={(text, analyzeNow) => {
          setRequestText(text);
          setErrorMessage(null);
          document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (analyzeNow) {
            void runAnalysis(text);
          } else {
            setTimeout(() => textareaRef.current?.focus(), 180);
          }
        }}
      />

      <QuickValidationModal
        isOpen={validationModalOpen}
        message={
          errorMessage ||
          'Paste a client message or try a sample request so BriefReady can extract requirements accurately.'
        }
        onClose={() => setValidationModalOpen(false)}
        onLoadSample={() => handleLoadSpecificSample(SAMPLE_REQUESTS[0].clientMessage, true)}
        onOpenBuilder={() => openGuide('builder')}
      />
    </div>
  );
}
