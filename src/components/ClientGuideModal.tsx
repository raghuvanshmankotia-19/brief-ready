import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileText,
  X,
} from 'lucide-react';

interface ClientGuideModalProps {
  isOpen: boolean;
  initialTab?: 'guide' | 'builder';
  onClose: () => void;
  onInsertRequest: (composedText: string, analyzeImmediately: boolean) => void;
}

const GUIDE_SECTIONS = [
  {
    title: '1. Project Goal & Outcome',
    why: 'Explains what success looks like so design and development decisions serve a real business goal.',
    vague: '“We need a nice website for our clinic.”',
    clear: '“Our goal is to help local patients book dental appointments online and reduce missed phone calls.”',
  },
  {
    title: '2. Exact Pages, Screens & Features',
    why: 'Page count and interactive flows (payments, booking, admin panels) are the biggest drivers of effort and cost.',
    vague: '“Make it simple and user friendly with a few pages and maybe payments later.”',
    clear: '“5 pages: Home, Services, Doctors, Reviews, Contact. Include a booking form and Google Maps. No online payments in Phase 1.”',
  },
  {
    title: '3. Target Deadline & Launch Date',
    why: '“ASAP” or “quickly” means different things to everyone. A real date prevents schedule surprises.',
    vague: '“We want to launch this quickly, ASAP.”',
    clear: '“Target launch is May 15, 2026 ahead of our new branch opening.”',
  },
  {
    title: '4. Budget Range',
    why: 'Aligns platform choice, custom design effort, and Phase 1 vs. Phase 2 scope right from day one.',
    vague: '“Keep it affordable and not too expensive.”',
    clear: '“Our budget range is ₹30,000 – ₹40,000 for Phase 1.”',
  },
  {
    title: '5. Content, Photos & Brand Assets',
    why: 'Waiting on text, logos, or product photos is the #1 reason freelance projects miss launch dates.',
    vague: '“We’ll share details on a call.”',
    clear: '“We already have a logo and doctor photos. We need help proofreading website copy.”',
  },
  {
    title: '6. Domain, Hosting & Approvals',
    why: 'Defines who owns accounts after launch and who signs off on designs (avoiding endless revisions).',
    vague: '“Handle everything end to end.”',
    clear: '“We already own our domain on GoDaddy. Dr. Sharma approves designs within 2 days (2 revision rounds).”',
  },
];

export function ClientGuideModal({
  isOpen,
  initialTab = 'guide',
  onClose,
  onInsertRequest,
}: ClientGuideModalProps) {
  const [tab, setTab] = useState<'guide' | 'builder'>(initialTab);
  const [projectType, setProjectType] = useState('');
  const [goal, setGoal] = useState('');
  const [audience, setAudience] = useState('');
  const [features, setFeatures] = useState('');
  const [deadline, setDeadline] = useState('');
  const [budget, setBudget] = useState('');
  const [assets, setAssets] = useState('');
  const [constraints, setConstraints] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function buildComposedText(): string {
    const lines: string[] = [];
    if (projectType.trim()) lines.push(`We need ${projectType.trim()}.`);
    if (goal.trim()) lines.push(`Our main goal is ${goal.trim()}.`);
    if (audience.trim()) lines.push(`The primary audience is ${audience.trim()}.`);
    if (features.trim()) lines.push(`Required pages and features: ${features.trim()}.`);
    if (deadline.trim()) lines.push(`Target deadline: ${deadline.trim()}.`);
    if (budget.trim()) lines.push(`Budget: ${budget.trim()}.`);
    if (assets.trim()) lines.push(`Content and assets: ${assets.trim()}.`);
    if (constraints.trim()) lines.push(`Additional preferences/constraints: ${constraints.trim()}.`);
    return lines.join('\n\n');
  }

  const composed = buildComposedText();
  const hasBuilderContent = composed.trim().length >= 10;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121014]/70 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={onClose}
    >
      <div
        className="poster-card flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="plum-dots flex items-start justify-between gap-4 border-b-[3px] border-[#121014] px-5 py-5 text-white sm:px-6">
          <div>
            <h2 id="guide-modal-title" className="font-display text-2xl font-extrabold tracking-tight text-[#f3cf5a]">
              Client Request Guide & Builder
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#ebe2f7]">
              See what details prevent misunderstandings — or fill the form below to build a clear project request.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border-2 border-white/30 text-white transition-colors hover:bg-[#ea6a47] hover:border-[#121014] shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 border-b-2 border-[#121014] bg-[#fbf3e7] px-5 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setTab('guide')}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              tab === 'guide'
                ? 'border-[#121014] bg-[#f3cf5a] text-[#121014]'
                : 'border-transparent text-[#361c4d] hover:border-[#121014]/30 hover:bg-white'
            }`}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            What to Include (6 Essentials)
          </button>
          <button
            type="button"
            onClick={() => setTab('builder')}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              tab === 'builder'
                ? 'border-[#121014] bg-[#f3cf5a] text-[#121014]'
                : 'border-transparent text-[#361c4d] hover:border-[#121014]/30 hover:bg-white'
            }`}
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            Build a Clear Request
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto bg-[#fffcf7] px-5 py-5 sm:px-6">
          {tab === 'guide' ? (
            <div className="space-y-4">
              <div className="rounded-lg border-2 border-[#121014] bg-[#ebe2f7] px-4 py-3.5 text-sm leading-6 text-[#121014]">
                <strong className="font-bold text-[#361c4d]">Good to know:</strong> You can still paste rough WhatsApp messages anytime — RVM Solutions finds the gaps automatically. This guide shows clients what helps most.
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {GUIDE_SECTIONS.map((sec) => (
                  <div
                    key={sec.title}
                    className="rounded-lg border-2 border-[#121014] bg-white p-4 flex flex-col gap-3"
                  >
                    <div>
                      <h3 className="font-display text-xl font-extrabold text-[#361c4d]">
                        {sec.title}
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-[#2b2530]">{sec.why}</p>
                    </div>
                    <div className="mt-auto space-y-2 text-sm">
                      <div className="flex items-start gap-2 rounded-md border border-[#121014]/25 bg-[#fef3c7] px-3 py-2 text-[#121014]">
                        <AlertCircle className="mt-0.5 h-4 w-4 text-[#b45309] shrink-0" aria-hidden="true" />
                        <span>
                          <strong className="font-bold">Vague:</strong> {sec.vague}
                        </span>
                      </div>
                      <div className="flex items-start gap-2 rounded-md border border-[#121014]/25 bg-emerald-50 px-3 py-2 text-emerald-950">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                        <span>
                          <strong className="font-bold">Clear:</strong> {sec.clear}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm leading-6 text-[#2b2530]">
                Fill in whatever you know right now. Leave unknown fields blank — RVM Solutions will automatically mark them <strong>“To be confirmed”</strong> and create questions for them.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="bld-type" className="block text-sm font-bold text-[#121014]">
                    What are we building?
                  </label>
                  <input
                    id="bld-type"
                    type="text"
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    placeholder="e.g., a 5-page website for a family bakery in Shimla"
                    className="mt-1.5 w-full rounded-lg border-2 border-[#121014] bg-white px-3.5 py-2.5 text-base text-[#121014] focus:border-[#ea6a47] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="bld-goal" className="block text-sm font-bold text-[#121014]">
                    Primary goal
                  </label>
                  <input
                    id="bld-goal"
                    type="text"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="e.g., receive custom cake orders via WhatsApp"
                    className="mt-1.5 w-full rounded-lg border-2 border-[#121014] bg-white px-3.5 py-2.5 text-base text-[#121014] focus:border-[#ea6a47] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="bld-audience" className="block text-sm font-bold text-[#121014]">
                    Target audience
                  </label>
                  <input
                    id="bld-audience"
                    type="text"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    placeholder="e.g., local families ordering on mobile"
                    className="mt-1.5 w-full rounded-lg border-2 border-[#121014] bg-white px-3.5 py-2.5 text-base text-[#121014] focus:border-[#ea6a47] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="bld-features" className="block text-sm font-bold text-[#121014]">
                    Pages, screens & key features
                  </label>
                  <textarea
                    id="bld-features"
                    rows={3}
                    value={features}
                    onChange={(e) => setFeatures(e.target.value)}
                    placeholder="e.g., Home, Menu gallery, Custom Order form, WhatsApp button, Google Maps location"
                    className="mt-1.5 w-full rounded-lg border-2 border-[#121014] bg-white px-3.5 py-2.5 text-base text-[#121014] focus:border-[#ea6a47] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="bld-deadline" className="block text-sm font-bold text-[#121014]">
                    Target deadline (optional)
                  </label>
                  <input
                    id="bld-deadline"
                    type="text"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    placeholder="e.g., by May 25, 2026"
                    className="mt-1.5 w-full rounded-lg border-2 border-[#121014] bg-white px-3.5 py-2.5 text-base text-[#121014] focus:border-[#ea6a47] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="bld-budget" className="block text-sm font-bold text-[#121014]">
                    Budget range (optional)
                  </label>
                  <input
                    id="bld-budget"
                    type="text"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="e.g., ₹25,000 – ₹35,000"
                    className="mt-1.5 w-full rounded-lg border-2 border-[#121014] bg-white px-3.5 py-2.5 text-base text-[#121014] focus:border-[#ea6a47] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="bld-assets" className="block text-sm font-bold text-[#121014]">
                    Logo, photos & text owner
                  </label>
                  <input
                    id="bld-assets"
                    type="text"
                    value={assets}
                    onChange={(e) => setAssets(e.target.value)}
                    placeholder="e.g., Client has logo & photos"
                    className="mt-1.5 w-full rounded-lg border-2 border-[#121014] bg-white px-3.5 py-2.5 text-base text-[#121014] focus:border-[#ea6a47] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="bld-constraints" className="block text-sm font-bold text-[#121014]">
                    Domain, hosting or preferences
                  </label>
                  <input
                    id="bld-constraints"
                    type="text"
                    value={constraints}
                    onChange={(e) => setConstraints(e.target.value)}
                    placeholder="e.g., Mobile-first, no login needed"
                    className="mt-1.5 w-full rounded-lg border-2 border-[#121014] bg-white px-3.5 py-2.5 text-base text-[#121014] focus:border-[#ea6a47] focus:outline-none"
                  />
                </div>
              </div>

              {composed && (
                <div className="rounded-lg border-2 border-[#121014] bg-[#ebe2f7] p-4">
                  <p className="text-sm font-bold text-[#361c4d]">Live preview</p>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-[#121014]">
                    {composed}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#121014] bg-[#fbf3e7] px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="poster-btn min-h-[44px] rounded-lg bg-white px-5 py-2 text-sm font-bold text-[#121014] hover:bg-[#ebe2f7]"
          >
            Close
          </button>

          {tab === 'guide' ? (
            <button
              type="button"
              onClick={() => setTab('builder')}
              className="poster-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#ea6a47] px-5 py-2 text-sm font-bold text-white hover:bg-[#cf5230]"
            >
              Open Guided Request Builder
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!hasBuilderContent}
                onClick={() => {
                  onInsertRequest(composed, false);
                  onClose();
                }}
                className="poster-btn min-h-[44px] rounded-lg bg-[#f3cf5a] px-5 py-2 text-sm font-bold text-[#121014] hover:bg-[#e5be41] disabled:opacity-50"
              >
                Insert into Box
              </button>
              <button
                type="button"
                disabled={!hasBuilderContent}
                onClick={() => {
                  onInsertRequest(composed, true);
                  onClose();
                }}
                className="poster-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#ea6a47] px-5 py-2 text-sm font-bold text-white hover:bg-[#cf5230] disabled:opacity-50"
              >
                Insert & Analyze Now
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
