import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock,
  Compass,
  FilePlus2,
  FileSearch,
  FileText,
  Layers,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { CitylineDivider } from './components/CitylineDivider.tsx';
import { ClientGuideModal } from './components/ClientGuideModal.tsx';
import { ComparisonAndFaq } from './components/ComparisonAndFaq.tsx';
import { Header } from './components/Header.tsx';
import { QuickValidationModal } from './components/QuickValidationModal.tsx';
import { ResilientImage } from './components/ResilientImage.tsx';
import { ReviewWorkspace } from './components/ReviewWorkspace.tsx';
import { TechMotionIcon } from './components/TechMotionIcon.tsx';
import { WelcomeModal, type WelcomeAction } from './components/WelcomeModal.tsx';
import { SAMPLE_REQUESTS } from './data/samples.ts';
import type { BriefAnalysis } from './types/brief.ts';

const MAX_CHARS = 15000;
const MIN_CHARS = 10;

const HOW_WORKSPACE_IMG = '/src/assets/images/rvm_studio_workspace.jpg';

type StudioTab = 'compose' | 'samples' | 'checklist';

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
  const [studioTab, setStudioTab] = useState<StudioTab>('compose');
  const [engineMode, setEngineMode] = useState<'auto' | 'rule_based'>('auto');
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [sampleCursor, setSampleCursor] = useState(0);
  const [analysis, setAnalysis] = useState<BriefAnalysis | null>(null);
  // Strictly in-memory session history (cleared on tab close — zero permanent storage)
  const [sessionDrafts, setSessionDrafts] = useState<BriefAnalysis[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [welcomeOpen, setWelcomeOpen] = useState(true);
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
      setStudioTab('compose');
      setValidationModalOpen(true);
      return;
    }

    if (trimmed.length < MIN_CHARS) {
      const msg = `That message is too short (${trimmed.length} characters). Add at least one clear sentence describing what the client needs.`;
      setErrorMessage(msg);
      setStudioTab('compose');
      setValidationModalOpen(true);
      return;
    }

    if (trimmed.length > MAX_CHARS) {
      setErrorMessage(
        `This request is ${trimmed.length.toLocaleString()} characters, which exceeds the ${MAX_CHARS.toLocaleString()}-character limit. Trim earlier email threads and try again.`,
      );
      setStudioTab('compose');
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

  function handleLoadNextExample(autoRun = false) {
    const sample = SAMPLE_REQUESTS[sampleCursor % SAMPLE_REQUESTS.length];
    setSampleCursor((prev) => prev + 1);
    setRequestText(sample.clientMessage);
    setStudioTab('compose');
    setErrorMessage(null);
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (autoRun) {
      void runAnalysis(sample.clientMessage);
    } else {
      setTimeout(() => textareaRef.current?.focus(), 180);
    }
  }

  function handleLoadSpecificSample(message: string, autoAnalyze: boolean) {
    setRequestText(message);
    setStudioTab('compose');
    setErrorMessage(null);
    if (autoAnalyze) {
      void runAnalysis(message);
    } else {
      document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => textareaRef.current?.focus(), 180);
    }
  }

  function handleReset() {
    setAnalysis(null);
    setRequestText('');
    setStudioTab('compose');
    setErrorMessage(null);
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => textareaRef.current?.focus(), 200);
  }

  function handleHeaderAction() {
    if (analysis) {
      handleReset();
    } else {
      handleLoadNextExample(true);
    }
  }

  function openGuide(tab: 'guide' | 'builder') {
    setGuideInitialTab(tab);
    setGuideOpen(true);
  }

  function handleWelcomeAction(action: WelcomeAction) {
    setWelcomeOpen(false);
    if (action === 'sample') {
      handleLoadSpecificSample(SAMPLE_REQUESTS[0].clientMessage, true);
    } else if (action === 'builder') {
      openGuide('builder');
    } else {
      setStudioTab('compose');
      document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => textareaRef.current?.focus(), 220);
    }
  }

  const charCount = requestText.length;
  const nearLimit = charCount > MAX_CHARS * 0.85;
  const overLimit = charCount > MAX_CHARS;
  const featuredSample = SAMPLE_REQUESTS[0];
  const secondarySamples = SAMPLE_REQUESTS.slice(1);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#faf2e6] text-[#121014] scroll-mt-28">
      <Header hasResults={Boolean(analysis)} onPrimaryAction={handleHeaderAction} />

      <main className="flex-1">
        {/* STAND-OUT ABOVE-THE-FOLD SPLIT STUDIO COMMAND DECK */}
        <section id="studio" className="no-print sunburst-hero scroll-mt-24">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
              {/* LEFT RAIL: Vertical Poster Masthead & Stacked Action Rail */}
              <div className="flex flex-col justify-between gap-6 lg:col-span-4">
                <div>
                  <div className="poster-card plum-dots -rotate-[1deg] rounded-xl px-5 py-5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#f3cf5a]">
                      CodeWarriors India 2026 · BuildX
                    </p>
                    <h1
                      id="hero-heading"
                      className="font-display mt-2 text-4xl sm:text-5xl lg:text-[3.3rem] font-extrabold leading-[0.98] tracking-tight text-white [text-wrap:balance]"
                    >
                      TURN VAGUE CHATS INTO{' '}
                      <span className="text-[#ea6a47]">CLEAR BRIEFS.</span>
                    </h1>
                  </div>

                  <div className="poster-card-sm -mt-2 ml-2 inline-flex rotate-[0.8deg] rounded-md bg-[#f3cf5a] px-3 py-1">
                    <span className="font-display text-base font-extrabold tracking-wide text-[#121014]">
                      RVM SOLUTIONS · EVIDENCE-FIRST STUDIO
                    </span>
                  </div>

                  <p className="mt-4 text-base leading-7 font-medium text-[#2b2530]">
                    Every confirmed requirement is checked verbatim against your client&apos;s raw
                    message. Missing decisions stay marked “To be confirmed” — zero guesswork.
                  </p>
                </div>

                {/* Vertical Stacked Navigation/Action Rail (Different from typical horizontal hero buttons) */}
                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleLoadNextExample(true)}
                    className="poster-btn flex min-h-[48px] w-full items-center justify-between rounded-lg bg-[#f3cf5a] px-4 py-2.5 text-[15px] font-bold text-[#121014] hover:bg-[#e5be41]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Run Live Sample Now
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => openGuide('builder')}
                    className="poster-btn flex min-h-[48px] w-full items-center justify-between rounded-lg bg-white px-4 py-2.5 text-[15px] font-bold text-[#121014] hover:bg-[#ebe2f7]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <ClipboardList className="h-4 w-4 text-[#361c4d] shrink-0" aria-hidden="true" />
                      6-Point Request Builder
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#361c4d] shrink-0" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setWelcomeOpen(true)}
                    className="poster-btn flex min-h-[46px] w-full items-center justify-between rounded-lg bg-[#ebe2f7] px-4 py-2 text-sm font-bold text-[#361c4d] hover:bg-[#dfd1f2]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Open Welcome Tour
                    </span>
                    <span className="font-mono text-xs">Popup</span>
                  </button>
                </div>

                {/* Compact 3-Row Vertical Ledger */}
                <dl className="divide-y-2 divide-[#121014]/20 rounded-xl border-2 border-[#121014] bg-white px-4">
                  <div className="flex items-center justify-between py-2.5 text-sm">
                    <dt className="font-bold text-[#4a4252]">Quote check</dt>
                    <dd className="font-display text-lg font-extrabold text-[#361c4d]">
                      100% Verbatim
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5 text-sm">
                    <dt className="font-bold text-[#4a4252]">Exports</dt>
                    <dd className="font-display text-lg font-extrabold text-[#cf5230]">
                      PDF · MD · JSON
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5 text-sm">
                    <dt className="font-bold text-[#4a4252]">Client storage</dt>
                    <dd className="font-display text-lg font-extrabold text-[#121014]">
                      Zero Retention
                    </dd>
                  </div>
                </dl>
              </div>

              {/* RIGHT 8-COL CANVAS: REAL Interactive Tabbed Studio Binder (Works immediately above the fold!) */}
              <div className="lg:col-span-8 flex flex-col">
                {/* Folder-Style Tabs Sitting Along Top Edge */}
                <div
                  role="tablist"
                  aria-label="Studio workspace tabs"
                  className="no-print flex flex-wrap items-end gap-1.5 pl-2"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={studioTab === 'compose'}
                    onClick={() => setStudioTab('compose')}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-t-xl border-x-[2.5px] border-t-[2.5px] border-[#121014] px-4 py-2 text-sm font-extrabold transition-colors whitespace-nowrap ${
                      studioTab === 'compose'
                        ? 'bg-white text-[#361c4d] translate-y-[2.5px] pb-[10.5px]'
                        : 'bg-[#ebe2f7] text-[#361c4d] hover:bg-[#f3cf5a]'
                    }`}
                  >
                    📝 01. Paste Request
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={studioTab === 'samples'}
                    onClick={() => setStudioTab('samples')}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-t-xl border-x-[2.5px] border-t-[2.5px] border-[#121014] px-4 py-2 text-sm font-extrabold transition-colors whitespace-nowrap ${
                      studioTab === 'samples'
                        ? 'bg-white text-[#361c4d] translate-y-[2.5px] pb-[10.5px]'
                        : 'bg-[#ebe2f7] text-[#361c4d] hover:bg-[#f3cf5a]'
                    }`}
                  >
                    🎯 02. Quick Samples
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={studioTab === 'checklist'}
                    onClick={() => setStudioTab('checklist')}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-t-xl border-x-[2.5px] border-t-[2.5px] border-[#121014] px-4 py-2 text-sm font-extrabold transition-colors whitespace-nowrap ${
                      studioTab === 'checklist'
                        ? 'bg-white text-[#361c4d] translate-y-[2.5px] pb-[10.5px]'
                        : 'bg-[#ebe2f7] text-[#361c4d] hover:bg-[#f3cf5a]'
                    }`}
                  >
                    ✅ 03. 6-Point Check ({readinessCount}/6)
                  </button>
                </div>

                {/* Main Studio Binder Card */}
                <form
                  onSubmit={handleFormSubmit}
                  noValidate
                  className="no-print poster-card flex flex-1 flex-col overflow-hidden rounded-b-xl rounded-tr-xl bg-white"
                >
                  {/* Top Control Ribbon */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#121014] bg-[#fbf3e7] px-5 py-3">
                    <div className="flex items-center gap-2.5 text-sm font-bold text-[#361c4d]">
                      <TechMotionIcon variant="scanner" className="h-7 w-7" />
                      <span>Live Brief Workbench</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-mono tabular-nums ${
                          overLimit
                            ? 'text-red-800'
                            : nearLimit
                              ? 'text-[#b45309]'
                              : 'text-[#121014]'
                        }`}
                      >
                        {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(requestText.length > 0 || analysis) && (
                        <button
                          type="button"
                          onClick={handleReset}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border-2 border-[#121014] bg-white px-3 py-1 text-xs font-bold text-[#121014] hover:bg-[#ebe2f7] whitespace-nowrap"
                        >
                          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                          New Request
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openGuide('guide')}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border-2 border-[#121014] bg-white px-3 py-1 text-xs font-bold text-[#361c4d] hover:bg-[#f3cf5a] whitespace-nowrap"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        Guide
                      </button>
                    </div>
                  </div>

                  {/* Dynamic Tab Content */}
                  <div className="flex-1 p-5 sm:p-6 bg-[#fffcf7] flex flex-col gap-4">
                    {studioTab === 'compose' && (
                      <>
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
                          rows={10}
                          placeholder='Paste a WhatsApp message, email, or rough client note here...&#10;&#10;Example: "Hi! We need a modern and clean website for our bakery quickly. It should be mobile-responsive with our menu, cake gallery, and a WhatsApp button. Maybe online payments later."'
                          aria-describedby="request-readiness-bar request-error"
                          aria-invalid={Boolean(errorMessage)}
                          className={`flex-1 min-h-[240px] w-full resize-y rounded-lg border-2 px-4 py-4 text-base leading-7 text-[#121014] placeholder:text-[#7c7188] transition-colors focus:outline-none ${
                            errorMessage
                              ? 'border-red-700 bg-red-50'
                              : 'border-[#121014] bg-white focus:border-[#ea6a47]'
                          }`}
                        />

                        {/* Compact Horizontal Readiness Meter */}
                        <div
                          id="request-readiness-bar"
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-[#121014] bg-[#ebe2f7] px-4 py-2.5 text-sm"
                        >
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                            <span className="font-extrabold text-[#361c4d] font-mono tabular-nums">
                              {readinessCount}/6 essentials
                            </span>
                            <div className="flex items-center gap-1" aria-hidden="true">
                              {readiness.map((item) => (
                                <span
                                  key={item.label}
                                  title={`${item.label}: ${item.present ? 'Spotted' : 'Missing'}`}
                                  className={`h-2.5 w-6 rounded-xs border border-[#121014] ${
                                    item.present ? 'bg-emerald-500' : 'bg-white'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setStudioTab('checklist')}
                            className="font-bold text-[#cf5230] hover:underline decoration-2 underline-offset-4 whitespace-nowrap"
                          >
                            Inspect details →
                          </button>
                        </div>
                      </>
                    )}

                    {studioTab === 'samples' && (
                      <div className="flex-1 flex flex-col gap-3">
                        <p className="text-sm font-bold text-[#361c4d]">
                          Click any scenario to load it into the box or run instant analysis:
                        </p>
                        <div className="grid grid-cols-1 gap-3">
                          {SAMPLE_REQUESTS.map((s) => (
                            <div
                              key={s.id}
                              className="flex flex-col gap-3 rounded-lg border-2 border-[#121014] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold uppercase tracking-wider text-[#cf5230]">
                                  {s.context}
                                </p>
                                <p className="font-display text-xl font-extrabold text-[#121014]">
                                  {s.title}
                                </p>
                                <p className="mt-1 line-clamp-2 text-sm text-[#4a4252]">
                                  “{s.clientMessage}”
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleLoadSpecificSample(s.clientMessage, false)}
                                  className="poster-btn min-h-[40px] rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#121014] hover:bg-[#ebe2f7] whitespace-nowrap"
                                >
                                  Load
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleLoadSpecificSample(s.clientMessage, true)}
                                  className="poster-btn min-h-[40px] rounded-lg bg-[#361c4d] px-3.5 py-1.5 text-xs font-bold text-[#f3cf5a] hover:bg-[#4b2a68] whitespace-nowrap"
                                >
                                  Analyze
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {studioTab === 'checklist' && (
                      <div className="flex-1 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#361c4d]">
                            Live scan of your pasted message — {readinessCount}/6 essentials found
                          </p>
                          <button
                            type="button"
                            onClick={() => openGuide('builder')}
                            className="text-sm font-bold text-[#cf5230] hover:underline decoration-2 underline-offset-4"
                          >
                            Fill missing fields in Builder →
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {readiness.map((item) => (
                            <div
                              key={item.label}
                              className={`flex items-start gap-3 rounded-lg border-2 border-[#121014] p-3.5 text-sm ${
                                item.present
                                  ? 'bg-emerald-100 text-emerald-950'
                                  : 'bg-white text-[#2b2530]'
                              }`}
                            >
                              {item.present ? (
                                <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-800 shrink-0" aria-hidden="true" />
                              ) : (
                                <Circle className="mt-0.5 h-5 w-5 text-[#8c7e99] shrink-0" aria-hidden="true" />
                              )}
                              <div>
                                <p className="font-bold leading-snug">{item.label}</p>
                                <p className="mt-0.5 text-xs text-[#4a4252]">
                                  {item.present ? 'Detected in your message' : item.hint}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {errorMessage && (
                      <div
                        id="request-error"
                        role="alert"
                        className="rounded-lg border-2 border-[#121014] bg-red-100 px-4 py-3 text-sm font-bold text-red-950"
                      >
                        {errorMessage}
                      </div>
                    )}
                  </div>

                  {/* Anchored Bottom Action Dock (Unique Right-Primary Anchor!) */}
                  <div className="flex flex-col gap-3 border-t-[3px] border-[#121014] bg-[#361c4d] px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label htmlFor="analysis-mode" className="text-sm font-bold text-[#f3cf5a] whitespace-nowrap">
                        Engine:
                      </label>
                      <select
                        id="analysis-mode"
                        value={engineMode}
                        onChange={(e) => setEngineMode(e.target.value as 'auto' | 'rule_based')}
                        className="min-h-[42px] rounded-lg border-2 border-[#121014] bg-white px-3 py-1.5 text-sm font-bold text-[#121014] focus:border-[#f3cf5a] focus:outline-none"
                      >
                        <option value="auto">
                          {aiAvailable === false
                            ? 'Rule-Based (No server key)'
                            : 'Server Analyzer (Fallback safe)'}
                        </option>
                        <option value="rule_based">Rule-Based Only (Offline)</option>
                      </select>
                      {requestText.length > 0 && (
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => {
                            setRequestText('');
                            setErrorMessage(null);
                            textareaRef.current?.focus();
                          }}
                          className="min-h-[42px] rounded-lg px-3 py-1.5 text-sm font-bold text-[#ebe2f7] hover:bg-white/10"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="poster-btn inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#ea6a47] px-7 py-2.5 text-base font-extrabold text-white hover:bg-[#cf5230] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3cf5a] disabled:opacity-60 whitespace-nowrap"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          Analyze Request
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* Poster Cityline Divider */}
        <CitylineDivider />

        {/* Bold Editorial Feature Strip */}
        <div className="no-print border-b-[3px] border-[#121014] bg-[#121014] px-4 py-3 text-center text-xs sm:text-sm font-extrabold tracking-widest uppercase text-[#f3cf5a]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-1.5">
            <span>🔍 Evidence-First Extraction</span>
            <span className="text-[#ea6a47]" aria-hidden="true">•</span>
            <span>🌐 English & Hinglish Detection</span>
            <span className="text-[#ea6a47]" aria-hidden="true">•</span>
            <span>📄 Direct jsPDF Export</span>
            <span className="text-[#ea6a47]" aria-hidden="true">•</span>
            <span>🔐 Zero Client Storage</span>
          </div>
        </div>

        {/* Session Drafts & Live Analysis Results Area */}
        {(sessionDrafts.length > 0 || loading || analysis) && (
          <section className="cream-dots border-b-[3px] border-[#121014] py-10 sm:py-14">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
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
                  className="poster-card rounded-xl bg-white p-6 space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <TechMotionIcon variant="scanner" className="h-10 w-10" />
                    <div>
                      <p className="font-display text-2xl font-extrabold text-[#361c4d]">
                        Scanning request & verifying quotes...
                      </p>
                      <p className="text-sm text-[#4a4252]">
                        Checking confirmed requirements, vague terms, and missing decisions.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 animate-pulse">
                    <div className="lg:col-span-5 h-52 rounded-lg bg-[#fbf3e7]" />
                    <div className="lg:col-span-7 space-y-3">
                      <div className="h-20 rounded-lg bg-[#fbf3e7]" />
                      <div className="h-20 rounded-lg bg-[#fbf3e7]" />
                      <div className="h-12 rounded-lg bg-[#ebe2f7]" />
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
        )}

        {/* Asymmetric Bento Gallery for Sample Playbooks (1 Wide Spotlight + 2 Staggered Below) */}
        <section
          id="samples"
          aria-labelledby="samples-heading"
          className="no-print scroll-mt-28 bg-white"
        >
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 space-y-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-bold text-[#cf5230]">Client playbook gallery</p>
                <h2
                  id="samples-heading"
                  className="font-display mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#121014]"
                >
                  Real-world requests, ready to inspect
                </h2>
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

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Featured Full-Width Horizontal Spotlight Card */}
              <article className="poster-card lg:col-span-12 grid grid-cols-1 overflow-hidden rounded-xl bg-[#fffcf7] md:grid-cols-12">
                <div className="md:col-span-5 relative border-b-2 md:border-b-0 md:border-r-2 border-[#121014] bg-[#361c4d]">
                  {featuredSample.imageUrl && (
                    <ResilientImage
                      src={featuredSample.imageUrl}
                      alt={featuredSample.imageAlt || featuredSample.title}
                      fallbackTitle={featuredSample.title}
                      className={`h-64 md:h-full w-full object-cover ${
                        featuredSample.imagePosition || 'object-center'
                      }`}
                    />
                  )}
                </div>
                <div className="md:col-span-7 flex flex-col justify-between p-6 sm:p-8">
                  <div>
                    <p className="inline-block rounded-md border-2 border-[#121014] bg-[#361c4d] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#f3cf5a]">
                      Featured · {featuredSample.context}
                    </p>
                    <h3 className="font-display mt-3 text-3xl sm:text-4xl font-extrabold text-[#121014]">
                      {featuredSample.title}
                    </h3>
                    <p className="mt-3 text-base sm:text-lg leading-7 text-[#2b2530]">
                      “{featuredSample.clientMessage}”
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col gap-4 border-t-2 border-[#121014]/20 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <dl className="flex flex-wrap items-center gap-6 text-sm">
                      <div>
                        <dt className="font-bold text-emerald-900">Confirmed</dt>
                        <dd className="font-display text-2xl font-extrabold tabular-nums text-[#121014]">
                          {featuredSample.expectedHighlights.confirmed.length}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-bold text-[#92400e]">Unclear</dt>
                        <dd className="font-display text-2xl font-extrabold tabular-nums text-[#121014]">
                          {featuredSample.expectedHighlights.unclear.length}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-bold text-red-900">Missing</dt>
                        <dd className="font-display text-2xl font-extrabold tabular-nums text-[#121014]">
                          {featuredSample.expectedHighlights.missing.length}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleLoadSpecificSample(featuredSample.clientMessage, true)}
                        className="poster-btn min-h-[46px] rounded-lg bg-[#361c4d] px-5 py-2 text-sm font-bold text-[#f3cf5a] hover:bg-[#4b2a68] whitespace-nowrap"
                      >
                        Analyze now
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadSpecificSample(featuredSample.clientMessage, false)}
                        className="poster-btn min-h-[46px] rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#121014] hover:bg-[#fbf3e7] whitespace-nowrap"
                      >
                        Load & Edit
                      </button>
                    </div>
                  </div>
                </div>
              </article>

              {/* Two Staggered Offset Secondary Cards (7 / 5 split) */}
              {secondarySamples.map((sample, i) => {
                const isFirst = i === 0;
                return (
                  <article
                    key={sample.id}
                    className={`poster-card flex flex-col overflow-hidden rounded-xl bg-[#fffcf7] ${
                      isFirst ? 'lg:col-span-7' : 'lg:col-span-5'
                    }`}
                  >
                    <div
                      className={`border-b-2 border-[#121014] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider ${
                        isFirst ? 'bg-[#ea6a47] text-white' : 'bg-[#f3cf5a] text-[#121014]'
                      }`}
                    >
                      {sample.context}
                    </div>

                    {sample.imageUrl && (
                      <div className={`${isFirst ? 'aspect-[16/9]' : 'aspect-[4/3]'} w-full overflow-hidden border-b-2 border-[#121014] bg-[#fbf3e7]`}>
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

                      <div className="mt-5 flex flex-col gap-3 border-t-2 border-[#121014]/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-sm font-bold text-[#361c4d] font-mono tabular-nums">
                          {sample.expectedHighlights.confirmed.length}C ·{' '}
                          {sample.expectedHighlights.unclear.length}U ·{' '}
                          {sample.expectedHighlights.missing.length}M
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleLoadSpecificSample(sample.clientMessage, true)}
                            className={`poster-btn min-h-[42px] rounded-lg px-4 py-1.5 text-sm font-bold whitespace-nowrap ${
                              isFirst
                                ? 'bg-[#ea6a47] text-white hover:bg-[#cf5230]'
                                : 'bg-[#f3cf5a] text-[#121014] hover:bg-[#e5be41]'
                            }`}
                          >
                            Analyze
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLoadSpecificSample(sample.clientMessage, false)}
                            className="poster-btn min-h-[42px] rounded-lg bg-white px-3.5 py-1.5 text-sm font-bold text-[#121014] hover:bg-[#fbf3e7] whitespace-nowrap"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Split Vertical Timeline Method Section (Deep Plum Dot-Matrix) */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="no-print scroll-mt-28 plum-dots border-t-[3px] border-[#121014] text-white"
        >
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              {/* Left Sticky Editorial Frame */}
              <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
                <p className="text-sm font-bold text-[#f3cf5a]">Built for accuracy, not guesswork</p>
                <h2
                  id="how-heading"
                  className="font-display text-4xl sm:text-5xl font-extrabold leading-[1.02] tracking-tight text-white [text-wrap:balance]"
                >
                  Every Confirmed item must prove itself verbatim.
                </h2>
                <p className="text-base leading-7 text-[#ebe2f7]">
                  RVM Solutions runs a deterministic quote verifier that downgrades any paraphrased
                  or unverified claim from Confirmed to Unclear automatically.
                </p>

                <div className="overflow-hidden rounded-xl border-[3px] border-[#121014] bg-[#121014] shadow-[6px_6px_0_#ea6a47]">
                  <ResilientImage
                    src={HOW_WORKSPACE_IMG}
                    alt="Structured wireframe briefs and laptop workspace on a matte desk"
                    fallbackTitle="RVM Solutions Studio"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
              </div>

              {/* Right Vertical Step Track */}
              <div className="lg:col-span-7 space-y-5">
                <div className="rounded-xl border-2 border-[#121014] bg-white p-6 text-[#121014] shadow-[5px_5px_0_#f3cf5a]">
                  <div className="flex items-start gap-4">
                    <TechMotionIcon variant="scanner" className="h-12 w-12" />
                    <div>
                      <h3 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[#361c4d]">
                        <FileSearch className="h-5 w-5 text-[#ea6a47]" aria-hidden="true" />
                        01. Evidence-first extraction
                      </h3>
                      <p className="mt-1.5 text-base leading-7 text-[#2b2530]">
                        Separates goals, deliverables, features, deadlines, budgets, and constraints
                        while leaving unstated details marked “To be confirmed.”
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#121014] bg-white p-6 text-[#121014] shadow-[5px_5px_0_#ea6a47]">
                  <div className="flex items-start gap-4">
                    <TechMotionIcon variant="shield" className="h-12 w-12" />
                    <div>
                      <h3 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[#361c4d]">
                        <ShieldCheck className="h-5 w-5 text-[#361c4d]" aria-hidden="true" />
                        02. Server-side verbatim quote check
                      </h3>
                      <p className="mt-1.5 text-base leading-7 text-[#2b2530]">
                        Checks that every cited phrase appears literally inside the client request
                        before allowing it to stay Confirmed.
                      </p>
                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
                        <div className="rounded-lg border-2 border-[#121014] bg-emerald-100 p-3 text-emerald-950">
                          <p className="font-extrabold">✅ Match kept</p>
                          <p className="mt-0.5">“budget is around ₹35,000” → Confirmed</p>
                        </div>
                        <div className="rounded-lg border-2 border-[#121014] bg-[#f3cf5a] p-3 text-[#121014]">
                          <p className="font-extrabold">⚠️ Paraphrase downgraded</p>
                          <p className="mt-0.5">Guessed “Launch next Friday” → Unclear</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#121014] bg-white p-6 text-[#121014] shadow-[5px_5px_0_#ebe2f7]">
                  <div className="flex items-start gap-4">
                    <TechMotionIcon variant="gear" className="h-12 w-12" />
                    <div>
                      <h3 className="font-display flex items-center gap-2 text-2xl font-extrabold text-[#361c4d]">
                        <Layers className="h-5 w-5 text-[#ea6a47]" aria-hidden="true" />
                        03. Offline English & Hinglish fallback
                      </h3>
                      <p className="mt-1.5 text-base leading-7 text-[#2b2530]">
                        Runs smoothly even without an external AI key, spotting vague English and
                        Hinglish terms like “jaldi”, “sasta”, “modern”, and “ASAP”.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Persona Switcher + Comparison + Asymmetric FAQ */}
        <ComparisonAndFaq />

        {/* Security & Privacy Band */}
        <section
          id="security"
          aria-labelledby="security-heading"
          className="no-print scroll-mt-28 border-t-[3px] border-[#121014] bg-white"
        >
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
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
                    🔑 Server-only API keys
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#2b2530]">
                    All external requests run strictly inside Express / Vercel serverless routes.
                    Zero secrets are ever exposed to browser code or build bundles.
                  </p>
                </div>
                <div className="poster-card-sm rounded-xl bg-[#ebe2f7] p-5">
                  <h3 className="font-display text-xl font-extrabold text-[#361c4d]">
                    🧹 Zero persistent storage
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#2b2530]">
                    Client text is processed in memory with zero retention, no database, no login
                    tracking, and no request body logging.
                  </p>
                </div>
                <div className="poster-card-sm rounded-xl bg-[#fef3c7] p-5">
                  <h3 className="font-display text-xl font-extrabold text-[#121014]">
                    🚦 Validation & rate limiting
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#2b2530]">
                    64KB body caps, 10–15,000 char checks, same-origin enforcement, and per-IP
                    throttling protect the backend.
                  </p>
                </div>
                <div className="poster-card-sm rounded-xl bg-[#fbf3e7] p-5">
                  <h3 className="font-display text-xl font-extrabold text-[#361c4d]">
                    🛡️ XSS-safe React rendering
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
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-4">
              <TechMotionIcon variant="rocket" className="h-14 w-14 hidden sm:block" />
              <div>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                  Ready to review your next client request?
                </h2>
                <p className="mt-1.5 text-base font-medium text-[#fff7f4]">
                  No login, no setup, and no database — paste a message inside RVM Solutions right now.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setWelcomeOpen(true)}
                className="poster-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-[15px] font-bold text-[#121014] hover:bg-[#ebe2f7] whitespace-nowrap"
              >
                Welcome Tour
              </button>
              <a
                href="#studio"
                className="poster-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-lg bg-[#f3cf5a] px-6 py-3 text-[15px] font-bold text-[#121014] hover:bg-white whitespace-nowrap"
              >
                Back to Studio
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Ink-Black Footer */}
      <footer className="no-print border-t-[3px] border-[#121014] bg-[#121014] text-[#ebe2f7]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-sm">
              <p className="font-display text-3xl font-extrabold tracking-tight leading-none">
                <span className="text-[#f3cf5a]">RVM</span>{' '}
                <span className="text-[#ea6a47]">SOLUTIONS</span>
              </p>
              <p className="mt-3 text-sm leading-6 text-[#d5cbe2]">
                CodeWarriors India 2026 (BuildX) — Round 2 Submission by{' '}
                <strong className="text-white">Raghuvansh Mankotia</strong> (Solo), Central
                University of Himachal Pradesh.
              </p>
            </div>

            <div className="flex flex-wrap gap-10 text-sm">
              <div className="space-y-2.5">
                <p className="font-bold text-[#f3cf5a]">Studio</p>
                <div className="flex flex-col gap-2 text-[#d5cbe2]">
                  <a href="#studio" className="hover:text-white transition-colors">
                    Live Workbench
                  </a>
                  <a href="#samples" className="hover:text-white transition-colors">
                    Client Playbooks
                  </a>
                  <a href="#comparison" className="hover:text-white transition-colors">
                    Role Comparison
                  </a>
                  <button
                    type="button"
                    onClick={() => setWelcomeOpen(true)}
                    className="text-left hover:text-white transition-colors"
                  >
                    Welcome Popup
                  </button>
                </div>
              </div>
              <div className="space-y-2.5">
                <p className="font-bold text-[#f3cf5a]">Resources</p>
                <div className="flex flex-col gap-2 text-[#d5cbe2]">
                  <a href="#how-it-works" className="hover:text-white transition-colors">
                    Method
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
            <span>RVM Solutions · Server-side analysis with deterministic rule-based fallback</span>
          </div>
        </div>
      </footer>

      <WelcomeModal
        isOpen={welcomeOpen}
        onClose={() => setWelcomeOpen(false)}
        onChooseAction={handleWelcomeAction}
      />

      <ClientGuideModal
        isOpen={guideOpen}
        initialTab={guideInitialTab}
        onClose={() => setGuideOpen(false)}
        onInsertRequest={(text, analyzeNow) => {
          setRequestText(text);
          setStudioTab('compose');
          setErrorMessage(null);
          if (analyzeNow) {
            void runAnalysis(text);
          } else {
            document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            setTimeout(() => textareaRef.current?.focus(), 180);
          }
        }}
      />

      <QuickValidationModal
        isOpen={validationModalOpen}
        message={
          errorMessage ||
          'Paste a client message or try a sample request so RVM Solutions can extract requirements accurately.'
        }
        onClose={() => setValidationModalOpen(false)}
        onLoadSample={() => handleLoadSpecificSample(SAMPLE_REQUESTS[0].clientMessage, true)}
        onOpenBuilder={() => openGuide('builder')}
      />
    </div>
  );
}
