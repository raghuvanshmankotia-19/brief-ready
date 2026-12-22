import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock,
  FilePlus2,
  FileSearch,
  FileText,
  Layers,
  Loader2,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { CitylineDivider } from './components/CitylineDivider.tsx';
import { ClientGuideModal } from './components/ClientGuideModal.tsx';
import { ComparisonAndFaq } from './components/ComparisonAndFaq.tsx';
import { Header } from './components/Header.tsx';
import { QuickValidationModal } from './components/QuickValidationModal.tsx';
import { ResilientImage } from './components/ResilientImage.tsx';
import { ReviewWorkspace } from './components/ReviewWorkspace.tsx';
import { SAMPLE_REQUESTS } from './data/samples.ts';
import type { BriefAnalysis } from './types/brief.ts';

const MAX_CHARS = 15000;
const MIN_CHARS = 10;

const HERO_FREELANCER_IMG = '/src/assets/images/hero_freelancer_review_1797938053342.jpg';
const HOW_WORKSPACE_IMG = '/src/assets/images/briefready_editorial_workspace_1797866148777.jpg';

const SAMPLE_CARD_ACCENTS = [
  { strip: 'bg-[#361c4d] text-[#f3cf5a]', btn: 'bg-[#361c4d] text-[#f3cf5a] hover:bg-[#4b2a68]' },
  { strip: 'bg-[#ea6a47] text-white', btn: 'bg-[#ea6a47] text-white hover:bg-[#cf5230]' },
  { strip: 'bg-[#f3cf5a] text-[#121014]', btn: 'bg-[#f3cf5a] text-[#121014] hover:bg-[#e5be41]' },
];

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
  // Strictly in-memory session history (cleared on tab close — zero permanent storage)
  const [sessionDrafts, setSessionDrafts] = useState<BriefAnalysis[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [heroPreviewMode, setHeroPreviewMode] = useState<'verified' | 'raw'>('verified');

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

      const result = data as BriefAnalysis;
      setAnalysis(result);
      setSessionDrafts((prev) => {
        const deduped = prev.filter((d) => d.originalRequest !== result.originalRequest);
        return [result, ...deduped].slice(0, 5);
      });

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

  function handleAnalysisEdit(next: BriefAnalysis) {
    setAnalysis(next);
    setSessionDrafts((prev) =>
      prev.map((d) => (d.analyzedAt === next.analyzedAt ? next : d)),
    );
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
    <div id="top" className="min-h-screen flex flex-col bg-[#faf2e6] text-[#121014] scroll-mt-28">
      <Header hasResults={Boolean(analysis)} onPrimaryAction={handleHeaderAction} />

      <main className="flex-1">
        {/* Sunburst Poster Hero with Plum Dot-Grid Headline Plaque */}
        <section className="no-print sunburst-hero">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-sm font-bold text-[#361c4d]">
                  CodeWarriors India 2026 · Client Brief Review Platform
                </p>

                {/* Signature tilted deep plum dot-grid title block echoing the poster */}
                <div className="poster-card plum-dots mt-4 -rotate-[0.8deg] rounded-xl px-5 py-5 sm:px-6 sm:py-6">
                  <h1
                    id="hero-heading"
                    className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.02] [text-wrap:balance]"
                  >
                    Turn vague requests into{' '}
                    <span className="text-[#ea6a47]">clear project briefs.</span>
                  </h1>
                </div>

                {/* Gold sub-banner strip echoing "INDIA 2026" */}
                <div className="poster-card-sm -mt-2 ml-2 inline-flex self-start rotate-[0.6deg] rounded-lg bg-[#f3cf5a] px-4 py-1.5">
                  <span className="font-display text-base sm:text-lg font-extrabold tracking-wide text-[#121014]">
                    Quote-verified · Zero guesswork · Export PDF / MD / JSON
                  </span>
                </div>

                <p className="mt-5 max-w-xl text-base sm:text-lg leading-8 font-medium text-[#2b2530]">
                  Paste any WhatsApp chat, email, or rough client note. BriefReady verifies every
                  requirement against the exact source phrase, flags ambiguous wording, marks gaps
                  “To be confirmed,” and builds your reply email automatically.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <a
                    href="#analyzer"
                    className="poster-btn inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#ea6a47] px-6 py-3 text-[15px] font-bold text-white hover:bg-[#cf5230] whitespace-nowrap"
                  >
                    Start Brief Review
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={handleLoadNextExample}
                    className="poster-btn inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#f3cf5a] px-6 py-3 text-[15px] font-bold text-[#121014] hover:bg-[#e5be41] whitespace-nowrap"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Load Example
                  </button>

                  <button
                    type="button"
                    onClick={() => openGuide('guide')}
                    className="poster-btn inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-[15px] font-bold text-[#121014] hover:bg-[#ebe2f7] whitespace-nowrap"
                  >
                    <BookOpen className="h-4 w-4 text-[#361c4d]" aria-hidden="true" />
                    What to Include
                  </button>
                </div>

                <dl className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="poster-card-sm rounded-lg bg-white px-3.5 py-2.5">
                    <dt className="text-xs font-bold text-[#4a4252]">Quote check</dt>
                    <dd className="font-display text-xl font-extrabold text-[#361c4d] leading-tight">
                      100% Verbatim
                    </dd>
                  </div>
                  <div className="poster-card-sm rounded-lg bg-[#ebe2f7] px-3.5 py-2.5">
                    <dt className="text-xs font-bold text-[#361c4d]">Export suite</dt>
                    <dd className="font-display text-xl font-extrabold text-[#121014] leading-tight">
                      PDF · MD · JSON
                    </dd>
                  </div>
                  <div className="poster-card-sm rounded-lg bg-white px-3.5 py-2.5">
                    <dt className="text-xs font-bold text-[#4a4252]">Data storage</dt>
                    <dd className="font-display text-xl font-extrabold text-[#cf5230] leading-tight">
                      Zero Retention
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Right Column: Real Editorial Photograph + Live Product Proof Card */}
              <div className="lg:col-span-6 flex">
                <div className="poster-card flex w-full flex-col overflow-hidden rounded-xl bg-white">
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b-[3px] border-[#121014] bg-[#361c4d]">
                    <ResilientImage
                      src={HERO_FREELANCER_IMG}
                      alt="Freelance developer reviewing a printed client project brief at a sunlit studio desk"
                      fallbackTitle="BriefReady Studio Workspace"
                      className="h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#121014]/85 via-[#121014]/20 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-lg font-extrabold tracking-wide text-[#f3cf5a]">
                        Live Review Preview
                      </span>
                      <div className="flex items-center gap-1 rounded-lg border-2 border-[#121014] bg-[#361c4d] p-1">
                        <button
                          type="button"
                          onClick={() => setHeroPreviewMode('raw')}
                          className={`min-h-[32px] rounded-md px-3 py-1 text-xs font-bold transition-colors ${
                            heroPreviewMode === 'raw'
                              ? 'bg-white text-[#121014]'
                              : 'text-[#ebe2f7] hover:text-white'
                          }`}
                        >
                          Raw Message
                        </button>
                        <button
                          type="button"
                          onClick={() => setHeroPreviewMode('verified')}
                          className={`min-h-[32px] rounded-md px-3 py-1 text-xs font-bold transition-colors ${
                            heroPreviewMode === 'verified'
                              ? 'bg-[#f3cf5a] text-[#121014]'
                              : 'text-[#ebe2f7] hover:text-white'
                          }`}
                        >
                          Verified Brief
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 p-5 flex flex-col justify-between gap-4 bg-[#fffcf7]">
                    {heroPreviewMode === 'raw' ? (
                      <div className="rounded-lg border-2 border-[#121014] bg-white p-4 text-[15px] leading-7 text-[#121014]">
                        “Hi! We need a{' '}
                        <span className="rounded bg-[#f3cf5a] px-1 text-[#121014] font-semibold underline decoration-[#cf5230] decoration-wavy underline-offset-4">
                          modern
                        </span>{' '}
                        website for our bakery{' '}
                        <span className="rounded bg-[#f3cf5a] px-1 text-[#121014] font-semibold underline decoration-[#cf5230] decoration-wavy underline-offset-4">
                          quickly
                        </span>
                        . It should be simple with a{' '}
                        <span className="rounded bg-emerald-100 px-1 text-emerald-950 font-semibold">
                          menu
                        </span>{' '}
                        and{' '}
                        <span className="rounded bg-emerald-100 px-1 text-emerald-950 font-semibold">
                          WhatsApp button
                        </span>
                        . Maybe online payments later.”
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-sm">
                        <div className="rounded-lg border-2 border-[#121014] bg-emerald-100 p-3">
                          <p className="flex items-center gap-1.5 font-bold text-emerald-950">
                            <CheckCircle2 className="h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
                            Confirmed
                          </p>
                          <p className="mt-1 text-xs sm:text-sm leading-5 text-emerald-950 font-medium">
                            Menu & WhatsApp button
                          </p>
                        </div>
                        <div className="rounded-lg border-2 border-[#121014] bg-[#f3cf5a] p-3">
                          <p className="flex items-center gap-1.5 font-bold text-[#121014]">
                            <AlertTriangle className="h-4 w-4 text-[#92400e] shrink-0" aria-hidden="true" />
                            Unclear
                          </p>
                          <p className="mt-1 text-xs sm:text-sm leading-5 text-[#121014] font-medium">
                            “modern”, “quickly”, “simple”
                          </p>
                        </div>
                        <div className="rounded-lg border-2 border-[#121014] bg-red-100 p-3">
                          <p className="flex items-center gap-1.5 font-bold text-red-950">
                            <XCircle className="h-4 w-4 text-red-800 shrink-0" aria-hidden="true" />
                            Missing
                          </p>
                          <p className="mt-1 text-xs sm:text-sm leading-5 text-red-950 font-medium">
                            Deadline · Budget · Pages
                          </p>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleLoadSpecificSample(SAMPLE_REQUESTS[0].clientMessage, true)}
                      className="poster-btn inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#361c4d] px-4 py-2.5 text-sm font-bold text-[#f3cf5a] hover:bg-[#4b2a68]"
                    >
                      Run this bakery sample right now
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Poster Cityline Transition Strip */}
        <CitylineDivider />

        {/* Analyzer Workspace */}
        <section
          id="analyzer"
          aria-labelledby="workspace-heading"
          className="scroll-mt-28 cream-dots py-12 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <form
              onSubmit={handleFormSubmit}
              noValidate
              className="no-print poster-card overflow-hidden rounded-xl bg-white"
            >
              <div className="plum-dots flex flex-col gap-4 border-b-[3px] border-[#121014] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <h2
                    id="workspace-heading"
                    className="font-display text-2xl sm:text-3xl font-extrabold text-[#f3cf5a] tracking-tight"
                  >
                    Client Request Analyzer
                  </h2>
                  <p className="mt-1 text-sm text-[#ebe2f7]">
                    Paste any message below, load a sample, or open the step-by-step builder.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleLoadNextExample}
                    className="poster-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#f3cf5a] px-4 py-2 text-sm font-bold text-[#121014] hover:bg-[#e5be41] whitespace-nowrap shrink-0"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Load Sample
                  </button>
                  <button
                    type="button"
                    onClick={() => openGuide('builder')}
                    className="poster-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#121014] hover:bg-[#ebe2f7] whitespace-nowrap shrink-0"
                  >
                    <ClipboardList className="h-4 w-4 text-[#361c4d]" aria-hidden="true" />
                    Request Builder
                  </button>
                  {(requestText.length > 0 || analysis) && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="poster-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#ea6a47] px-4 py-2 text-sm font-bold text-white hover:bg-[#cf5230] whitespace-nowrap shrink-0"
                    >
                      <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                      New Request
                    </button>
                  )}
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5 bg-[#fffcf7]">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#121014]">Quick fill:</span>
                    {SAMPLE_REQUESTS.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => handleLoadSpecificSample(sample.clientMessage, false)}
                        className="min-h-[40px] rounded-lg border-2 border-[#121014] bg-white px-3.5 py-1.5 text-sm font-bold text-[#121014] transition-colors hover:bg-[#f3cf5a] whitespace-nowrap shrink-0"
                      >
                        {sample.title}
                      </button>
                    ))}
                  </div>
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      overLimit
                        ? 'text-red-800'
                        : nearLimit
                          ? 'text-[#b45309]'
                          : 'text-[#361c4d]'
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
                  className={`w-full resize-y rounded-lg border-2 px-4 py-4 text-base leading-7 text-[#121014] placeholder:text-[#7c7188] transition-colors focus:outline-none ${
                    errorMessage
                      ? 'border-red-700 bg-red-50'
                      : 'border-[#121014] bg-white focus:border-[#ea6a47]'
                  }`}
                />

                {/* Live Pre-Analysis Detail Check */}
                <div
                  id="request-readiness"
                  className="rounded-lg border-2 border-[#121014] bg-[#ebe2f7] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#121014]">
                      Pre-analysis detail check
                      <span className="ml-2 font-mono font-bold tabular-nums text-[#361c4d]">
                        {readinessCount}/6 essentials spotted
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => openGuide('guide')}
                      className="text-sm font-bold text-[#cf5230] hover:underline decoration-2 underline-offset-4"
                    >
                      Why do these 6 matter?
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {readiness.map((item) => (
                      <div
                        key={item.label}
                        className={`flex items-start gap-2.5 rounded-lg border-2 border-[#121014] px-3.5 py-2.5 text-sm transition-colors ${
                          item.present
                            ? 'bg-emerald-100 text-emerald-950'
                            : 'bg-white text-[#2b2530]'
                        }`}
                      >
                        {item.present ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-800 shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 text-[#8c7e99] shrink-0" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <p className="font-bold leading-snug">{item.label}</p>
                          {!item.present && (
                            <p className="mt-0.5 text-xs sm:text-sm text-[#4a4252]">{item.hint}</p>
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
                    className="rounded-lg border-2 border-[#121014] bg-red-100 px-4 py-3 text-sm sm:text-base font-bold text-red-950"
                  >
                    {errorMessage}
                  </div>
                )}

                <div className="flex flex-col gap-4 pt-1 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                    <button
                      type="submit"
                      disabled={loading}
                      className="poster-btn inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#ea6a47] px-7 py-3 text-[15px] font-bold text-white hover:bg-[#cf5230] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#121014] disabled:opacity-60 whitespace-nowrap"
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
                      className="poster-btn inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#f3cf5a] px-5 py-3 text-[15px] font-bold text-[#121014] hover:bg-[#e5be41] disabled:opacity-60 whitespace-nowrap"
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      Load Example
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => openGuide('guide')}
                      className="poster-btn inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-[15px] font-bold text-[#121014] hover:bg-[#ebe2f7] disabled:opacity-60 whitespace-nowrap"
                    >
                      <BookOpen className="h-4 w-4 text-[#361c4d]" aria-hidden="true" />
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
                        className="min-h-[50px] rounded-lg px-4 py-3 text-[15px] font-bold text-[#361c4d] transition-colors hover:bg-[#ebe2f7] whitespace-nowrap"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label htmlFor="analysis-mode" className="text-sm font-bold text-[#121014] whitespace-nowrap">
                      Mode:
                    </label>
                    <select
                      id="analysis-mode"
                      value={engineMode}
                      onChange={(e) => setEngineMode(e.target.value as 'auto' | 'rule_based')}
                      className="min-h-[44px] rounded-lg border-2 border-[#121014] bg-white px-3.5 py-2 text-sm font-bold text-[#121014] focus:border-[#ea6a47] focus:outline-none"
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

            {/* Session-Only Recent Briefs Switcher (zero disk/DB persistence) */}
            {sessionDrafts.length > 0 && (
              <div className="no-print poster-card-sm rounded-xl bg-white px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-sm text-[#121014] shrink-0">
                  <Clock className="h-4 w-4 text-[#ea6a47] shrink-0" aria-hidden="true" />
                  <span className="font-bold">Session drafts</span>
                  <span className="text-[#4a4252] hidden sm:inline">· clears on tab close</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {sessionDrafts.map((draft) => {
                    const isActive = analysis?.analyzedAt === draft.analyzedAt;
                    return (
                      <button
                        key={draft.analyzedAt}
                        type="button"
                        onClick={() => {
                          setAnalysis(draft);
                          setRequestText(draft.originalRequest);
                        }}
                        className={`min-h-[38px] rounded-lg border-2 border-[#121014] px-3.5 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-[#361c4d] text-[#f3cf5a]'
                            : 'bg-[#fbf3e7] text-[#121014] hover:bg-[#f3cf5a]'
                        }`}
                      >
                        {draft.overview.projectTitle}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setSessionDrafts([]);
                      setAnalysis(null);
                    }}
                    className="px-2.5 py-1.5 text-sm font-bold text-[#cf5230] hover:underline"
                  >
                    Clear list
                  </button>
                </div>
              </div>
            )}

            {loading && (
              <div
                aria-live="polite"
                aria-label="Analyzing project request"
                className="poster-card rounded-xl bg-white p-6 space-y-4 animate-pulse"
              >
                <div className="h-7 w-64 rounded bg-[#ebe2f7]" />
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-5 h-60 rounded-lg bg-[#fbf3e7]" />
                  <div className="lg:col-span-7 space-y-3">
                    <div className="h-24 rounded-lg bg-[#fbf3e7]" />
                    <div className="h-24 rounded-lg bg-[#fbf3e7]" />
                    <div className="h-14 rounded-lg bg-[#ebe2f7]" />
                  </div>
                </div>
              </div>
            )}

            <div ref={resultsAnchorRef} className="scroll-mt-28">
              {analysis && !loading && (
                <ReviewWorkspace
                  analysis={analysis}
                  onChange={handleAnalysisEdit}
                  onReset={handleReset}
                />
              )}
            </div>
          </div>
        </section>

        {/* Real Photo Case-Study Samples (Poster 3-Color Triad Strips) */}
        <section
          id="samples"
          aria-labelledby="samples-heading"
          className="no-print scroll-mt-28 border-t-[3px] border-[#121014] bg-white"
        >
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 space-y-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-bold text-[#cf5230]">Interactive client scenarios</p>
                <h2
                  id="samples-heading"
                  className="font-display mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#121014]"
                >
                  Try real client message samples
                </h2>
                <p className="mt-2 text-base leading-7 text-[#2b2530]">
                  Explore vague English requests, concrete budgets and dates, and mixed
                  English-Hindi (Hinglish) startup chats in one click.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openGuide('builder')}
                className="poster-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#f3cf5a] px-5 py-2.5 text-sm font-bold text-[#121014] hover:bg-[#e5be41] whitespace-nowrap shrink-0"
              >
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                Build custom request
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {SAMPLE_REQUESTS.map((sample, idx) => {
                const accent = SAMPLE_CARD_ACCENTS[idx % SAMPLE_CARD_ACCENTS.length];
                return (
                  <article
                    key={sample.id}
                    className="poster-card flex flex-col overflow-hidden rounded-xl bg-[#fffcf7]"
                  >
                    <div className={`border-b-2 border-[#121014] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider ${accent.strip}`}>
                      {sample.context}
                    </div>

                    {sample.imageUrl && (
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#fbf3e7] border-b-2 border-[#121014]">
                        <ResilientImage
                          src={sample.imageUrl}
                          alt={sample.imageAlt || sample.title}
                          fallbackTitle={sample.title}
                          className={`h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03] ${
                            sample.imagePosition || 'object-center'
                          }`}
                        />
                      </div>
                    )}

                    <div className="flex flex-1 flex-col p-6">
                      <h3 className="font-display text-2xl font-extrabold text-[#121014]">
                        {sample.title}
                      </h3>
                      <p className="mt-2.5 flex-1 text-base leading-7 text-[#2b2530]">
                        “{sample.clientMessage}”
                      </p>

                      <dl className="mt-5 grid grid-cols-3 gap-2 border-t-2 border-[#121014]/20 pt-4 text-sm">
                        <div>
                          <dt className="text-emerald-900 font-bold">Confirmed</dt>
                          <dd className="font-display text-2xl font-extrabold tabular-nums text-[#121014]">
                            {sample.expectedHighlights.confirmed.length}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#92400e] font-bold">Unclear</dt>
                          <dd className="font-display text-2xl font-extrabold tabular-nums text-[#121014]">
                            {sample.expectedHighlights.unclear.length}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-red-900 font-bold">Missing</dt>
                          <dd className="font-display text-2xl font-extrabold tabular-nums text-[#121014]">
                            {sample.expectedHighlights.missing.length}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleLoadSpecificSample(sample.clientMessage, true)}
                          className={`poster-btn min-h-[46px] flex-1 rounded-lg px-4 py-2 text-sm font-bold whitespace-nowrap ${accent.btn}`}
                        >
                          Analyze sample
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoadSpecificSample(sample.clientMessage, false)}
                          className="poster-btn min-h-[46px] rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#121014] hover:bg-[#fbf3e7] whitespace-nowrap"
                        >
                          Load & Edit
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* High-Contrast Deep Plum Dot-Matrix Section: How It Works */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="no-print scroll-mt-28 plum-dots border-t-[3px] border-[#121014] text-white"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 space-y-12">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
              <div className="space-y-5 lg:col-span-6">
                <p className="text-sm font-bold text-[#f3cf5a]">
                  Built for accuracy, not guesswork
                </p>
                <h2
                  id="how-heading"
                  className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl [text-wrap:balance]"
                >
                  Every Confirmed item must prove itself against the source message.
                </h2>
                <p className="text-base leading-7 text-[#ebe2f7] max-w-xl">
                  BriefReady pairs structured extraction with a strict quote verifier that moves any
                  paraphrased or unverified claim from Confirmed to Unclear automatically.
                </p>

                <div className="grid grid-cols-1 gap-3.5 pt-2 sm:grid-cols-2">
                  <div className="rounded-lg border-2 border-[#121014] bg-emerald-100 p-4 text-emerald-950 shadow-[4px_4px_0_#121014]">
                    <p className="text-sm font-extrabold">Verbatim match kept</p>
                    <p className="mt-1.5 text-sm leading-6">
                      “budget is around ₹35,000” appears literally → stays{' '}
                      <strong>Confirmed</strong>.
                    </p>
                  </div>
                  <div className="rounded-lg border-2 border-[#121014] bg-[#f3cf5a] p-4 text-[#121014] shadow-[4px_4px_0_#121014]">
                    <p className="text-sm font-extrabold">Paraphrase downgraded</p>
                    <p className="mt-1.5 text-sm leading-6">
                      Guessed “Launch next Friday” with no exact match → moved to{' '}
                      <strong>Unclear</strong>.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-xl border-[3px] border-[#121014] bg-[#121014] shadow-[6px_6px_0_#ea6a47]">
                  <ResilientImage
                    src={HOW_WORKSPACE_IMG}
                    alt="Structured wireframe briefs and laptop workspace on a deep navy matte desk"
                    fallbackTitle="BriefReady Review Studio"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <div className="border-t-2 border-[#121014] bg-[#121014] px-5 py-3.5 text-sm text-[#ebe2f7] flex flex-wrap items-center justify-between gap-3">
                    <span>From raw WhatsApp chats to clear briefs in under 2 minutes.</span>
                    <span className="font-mono text-[#f3cf5a] font-bold whitespace-nowrap shrink-0">
                      Quote-Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 pt-2 md:grid-cols-3">
              <div className="rounded-xl border-2 border-[#121014] bg-white p-6 text-[#121014] shadow-[4px_4px_0_#f3cf5a]">
                <FileSearch className="h-6 w-6 text-[#361c4d]" aria-hidden="true" />
                <h3 className="font-display mt-3 text-2xl font-extrabold text-[#361c4d]">
                  01. Evidence-first extraction
                </h3>
                <p className="mt-2 text-sm sm:text-base leading-6 text-[#2b2530]">
                  Separates goals, deliverables, features, deadlines, budgets, and constraints while
                  leaving missing items marked “To be confirmed.”
                </p>
              </div>

              <div className="rounded-xl border-2 border-[#121014] bg-white p-6 text-[#121014] shadow-[4px_4px_0_#ea6a47]">
                <ShieldCheck className="h-6 w-6 text-[#ea6a47]" aria-hidden="true" />
                <h3 className="font-display mt-3 text-2xl font-extrabold text-[#361c4d]">
                  02. Server-side quote check
                </h3>
                <p className="mt-2 text-sm sm:text-base leading-6 text-[#2b2530]">
                  Checks that every cited phrase appears literally inside the client request before
                  showing it as Confirmed.
                </p>
              </div>

              <div className="rounded-xl border-2 border-[#121014] bg-white p-6 text-[#121014] shadow-[4px_4px_0_#ebe2f7]">
                <Layers className="h-6 w-6 text-[#361c4d]" aria-hidden="true" />
                <h3 className="font-display mt-3 text-2xl font-extrabold text-[#361c4d]">
                  03. Deterministic fallback safety
                </h3>
                <p className="mt-2 text-sm sm:text-base leading-6 text-[#2b2530]">
                  Works even without an external key or internet API access, detecting English and
                  Hinglish vague terms reliably.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Commercial Use Cases, Comparison Table & Interactive FAQ */}
        <ComparisonAndFaq />

        {/* Security & Privacy Band */}
        <section
          id="security"
          aria-labelledby="security-heading"
          className="no-print scroll-mt-28 border-t-[3px] border-[#121014] bg-white"
        >
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <Lock className="h-7 w-7 text-[#ea6a47]" aria-hidden="true" />
                <h2
                  id="security-heading"
                  className="font-display mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#121014]"
                >
                  Security-first & private by design
                </h2>
                <p className="mt-3 text-base leading-7 text-[#2b2530]">
                  Browser HTML, CSS, and JavaScript are always visible in DevTools. True security
                  keeps every key, trust rule, and validation boundary strictly on the server — so
                  nothing private ever reaches the browser or GitHub.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                <div className="poster-card-sm rounded-xl bg-[#fbf3e7] p-5">
                  <h3 className="font-display text-xl font-extrabold text-[#361c4d]">
                    Server-only API keys
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#2b2530]">
                    All external requests run strictly inside Express / Vercel serverless routes.
                    Zero secrets are ever exposed to browser code or build bundles.
                  </p>
                </div>
                <div className="poster-card-sm rounded-xl bg-[#ebe2f7] p-5">
                  <h3 className="font-display text-xl font-extrabold text-[#361c4d]">
                    Zero persistent storage
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#2b2530]">
                    Client text is processed in memory with zero retention, no database, no login
                    tracking, and no request body logging.
                  </p>
                </div>
                <div className="poster-card-sm rounded-xl bg-[#fef3c7] p-5">
                  <h3 className="font-display text-xl font-extrabold text-[#121014]">
                    Validation & rate limiting
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#2b2530]">
                    64KB body caps, 10–15,000 char checks, same-origin enforcement, and per-IP
                    throttling protect the backend.
                  </p>
                </div>
                <div className="poster-card-sm rounded-xl bg-[#fbf3e7] p-5">
                  <h3 className="font-display text-xl font-extrabold text-[#361c4d]">
                    XSS-safe React rendering
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#2b2530]">
                    Highlighted quotes use plain React text nodes with strict CSP headers and zero
                    raw HTML injection.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bold Coral Closing CTA Band */}
        <section className="no-print border-t-[3px] border-[#121014] bg-[#ea6a47] text-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Ready to review your next client request?
              </h2>
              <p className="mt-1.5 text-base font-medium text-[#fff7f4]">
                No login, no setup, and no database — paste a message and get a clear brief in seconds.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="#analyzer"
                className="poster-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-lg bg-[#f3cf5a] px-6 py-3 text-[15px] font-bold text-[#121014] hover:bg-white whitespace-nowrap"
              >
                Analyze a Request
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Ink-Black Footer */}
      <footer className="no-print border-t-[3px] border-[#121014] bg-[#121014] text-[#ebe2f7]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-sm">
              <p className="font-display text-3xl font-extrabold tracking-tight leading-none">
                <span className="text-[#f3cf5a]">Brief</span>
                <span className="text-[#ea6a47]">Ready</span>
              </p>
              <p className="mt-3 text-sm leading-6 text-[#d5cbe2]">
                CodeWarriors India 2026 (BuildX) — Round 2 Submission by{' '}
                <strong className="text-white">Raghuvansh Mankotia</strong> (Solo), Central
                University of Himachal Pradesh.
              </p>
            </div>

            <div className="flex flex-wrap gap-10 text-sm">
              <div className="space-y-2.5">
                <p className="font-bold text-[#f3cf5a]">Product</p>
                <div className="flex flex-col gap-2 text-[#d5cbe2]">
                  <a href="#top" className="hover:text-white transition-colors">
                    Home
                  </a>
                  <a href="#analyzer" className="hover:text-white transition-colors">
                    Analyze Request
                  </a>
                  <a href="#samples" className="hover:text-white transition-colors">
                    Sample Scenarios
                  </a>
                  <a href="#comparison" className="hover:text-white transition-colors">
                    Comparison
                  </a>
                </div>
              </div>
              <div className="space-y-2.5">
                <p className="font-bold text-[#f3cf5a]">Resources</p>
                <div className="flex flex-col gap-2 text-[#d5cbe2]">
                  <a href="#how-it-works" className="hover:text-white transition-colors">
                    How It Works
                  </a>
                  <a href="#faq" className="hover:text-white transition-colors">
                    FAQ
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

          <div className="mt-8 border-t border-white/15 pt-5 text-sm text-[#a698b8] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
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
