import { useState } from 'react';
import { Check, ChevronDown, Minus } from 'lucide-react';
import { TechMotionIcon } from './TechMotionIcon.tsx';

const COMPARISON_ROWS = [
  {
    feature: 'Time to turn a raw chat into a draft brief',
    manual: '20–30 minutes manually copying notes',
    rvm: 'Under 2 minutes with one paste',
  },
  {
    feature: 'Source phrase traceability',
    manual: 'Easy to misquote or overlook wording',
    rvm: 'Verbatim inline highlights synced side-by-side',
  },
  {
    feature: 'Risk of invented deadlines or budgets',
    manual: 'Assumptions sneak into proposals',
    rvm: 'Strict quote check marks unstated items “To be confirmed”',
  },
  {
    feature: 'Vague terms (modern, quick, simple, jaldi)',
    manual: 'Often missed until mid-project rework',
    rvm: 'Flagged automatically with clarifying questions',
  },
  {
    feature: 'Client follow-up email & checklist',
    manual: 'Written from scratch for every lead',
    rvm: 'Auto-built in Friendly, Professional, or Firm Scope tone',
  },
  {
    feature: 'Hinglish / mixed English-Hindi chats',
    manual: 'Generic tools miss informal cues',
    rvm: 'Built-in detection for common Hinglish scope wording',
  },
];

const PERSONAS = [
  {
    id: 'freelancers',
    tab: '💻 Freelancers',
    role: 'Freelance Developers & Designers',
    headline: 'Stop quoting blind on half-finished WhatsApp messages.',
    detail:
      'Review informal WhatsApp or email leads right before pricing so scope boundaries, page counts, and revision rounds are locked down before you write a single line of code.',
    points: [
      'Instantly catches missing budgets and deadlines',
      'Drafts polite WhatsApp or email follow-ups automatically',
      'Keeps client text completely private in memory',
    ],
    accentBg: 'bg-[#361c4d]',
    accentText: 'text-[#f3cf5a]',
    bodyText: 'text-[#f5effc]',
  },
  {
    id: 'studios',
    tab: '🏢 Small Studios',
    role: 'Small Web & Product Studios',
    headline: 'Hand every designer and developer the same verified dossier.',
    detail:
      'Standardize client discovery across small teams with clean editable checklists, Markdown briefs, JSON exports, and formatted A4 PDF documents ready for client sign-off.',
    points: [
      'Export direct formatted PDFs via jsPDF',
      'Track client answers directly inside each question',
      'Separate blocker questions from kickoff clarifications',
    ],
    accentBg: 'bg-[#ea6a47]',
    accentText: 'text-white',
    bodyText: 'text-[#fff7f4]',
  },
  {
    id: 'builders',
    tab: '🎓 Campus Builders',
    role: 'Student Builders & Hackathon Teams',
    headline: 'Turn local shop & startup pitches into real project specs.',
    detail:
      'Handle English and Hinglish messages from local businesses and early founders professionally — zero logins, zero subscriptions, and instant offline rule-based fallback.',
    points: [
      'Supports Hinglish words like jaldi, sasta, achha, jaisa',
      'Works reliably even without an external AI key',
      '6-point guided template teaches clients what to share',
    ],
    accentBg: 'bg-[#f3cf5a]',
    accentText: 'text-[#361c4d]',
    bodyText: 'text-[#1f1b24]',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Does RVM Solutions save or share my client messages?',
    a: 'No. Client requests are processed strictly in memory and are never written to a database, logged to disk, or saved in browser storage. Session draft switching clears automatically when you close or refresh the tab.',
  },
  {
    q: 'Does it still work without an AI API key?',
    a: 'Yes. RVM Solutions includes a deterministic rule-based analyzer that runs even without an external AI key, covering requirement extraction, English and Hinglish vague-term detection, missing-decision checks, deliverables, and auto-reply email drafting.',
  },
  {
    q: 'How do you stop AI from inventing fake deadlines or features?',
    a: 'Every Confirmed item must pass a server-side verbatim quote check against the original pasted text. If a cited quote does not literally exist in the message, it is automatically downgraded from Confirmed to Unclear for manual review.',
  },
  {
    q: 'What export formats are supported for sending briefs to clients?',
    a: 'You can copy the full structured brief, copy only unresolved client questions, draft and copy an editable auto-reply email (.txt), download clean Markdown (.md), download structured JSON (.json), export a formatted PDF directly via jsPDF, or print.',
  },
  {
    q: 'Can clients use this on mobile phones?',
    a: 'Yes. RVM Solutions uses a responsive layout with 15px–16px readable text, 44px+ touch buttons, and direct sticky navigation links so both freelancers and clients can review briefs comfortably on phones and laptops.',
  },
  {
    q: 'Are any API keys or secrets exposed to Chrome DevTools?',
    a: 'No. All server secrets live exclusively in server-side environment variables inside Express / Vercel serverless functions. Frontend bundles contain zero API keys, passwords, or private credentials.',
  },
];

export function ComparisonAndFaq() {
  const [activePersona, setActivePersona] = useState(PERSONAS[0].id);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const currentPersona = PERSONAS.find((p) => p.id === activePersona) ?? PERSONAS[0];

  return (
    <>
      {/* Interactive Persona Switcher + Comparison Split */}
      <section
        id="comparison"
        aria-labelledby="comparison-heading"
        className="no-print scroll-mt-28 border-t-[3px] border-[#121014] bg-[#faf2e6]"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 space-y-14">
          {/* Interactive Tabbed Audience Switcher (Distinct from standard 3-box SaaS grids) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-4 flex flex-col justify-between gap-5">
              <div>
                <p className="text-sm font-bold text-[#cf5230]">Built for real workflows</p>
                <h2 className="font-display mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#121014]">
                  Who uses RVM Solutions every day
                </h2>
                <p className="mt-2.5 text-base leading-7 text-[#2b2530]">
                  Switch roles to see how the studio adapts before you send your next proposal.
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {PERSONAS.map((p) => {
                  const isActive = p.id === activePersona;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActivePersona(p.id)}
                      className={`poster-btn flex min-h-[50px] items-center justify-between rounded-lg px-4 py-2.5 text-left text-base font-bold ${
                        isActive
                          ? `${p.accentBg} ${p.accentText}`
                          : 'bg-white text-[#121014] hover:bg-[#ebe2f7]'
                      }`}
                    >
                      <span>{p.tab}</span>
                      <span className="font-mono text-xs opacity-80">
                        {isActive ? 'Viewing' : 'Select →'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 flex">
              <div
                className={`poster-card flex w-full flex-col justify-between rounded-xl p-6 sm:p-8 ${currentPersona.accentBg} ${currentPersona.bodyText}`}
              >
                <div>
                  <p className={`text-sm font-bold uppercase tracking-wider ${currentPersona.accentText}`}>
                    {currentPersona.role}
                  </p>
                  <h3 className={`font-display mt-2 text-3xl sm:text-4xl font-extrabold leading-[1.06] ${currentPersona.accentText}`}>
                    {currentPersona.headline}
                  </h3>
                  <p className="mt-4 max-w-2xl text-base sm:text-lg leading-7 font-medium">
                    {currentPersona.detail}
                  </p>
                </div>

                <ul className="mt-6 grid grid-cols-1 gap-3 border-t-2 border-current/25 pt-5 sm:grid-cols-3 text-sm font-bold">
                  {currentPersona.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Workflow Comparison Table */}
          <div className="space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-bold text-[#361c4d]">Head-to-head</p>
                <h2
                  id="comparison-heading"
                  className="font-display mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#121014]"
                >
                  Why teams replace guesswork with RVM Solutions
                </h2>
              </div>
              <p className="text-sm font-bold text-[#4a4252]">
                Side-by-side discovery breakdown
              </p>
            </div>

            <div className="poster-card overflow-x-auto rounded-xl bg-white">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="plum-dots border-b-[3px] border-[#121014] text-white">
                    <th className="px-5 py-4 font-display text-lg font-extrabold tracking-wide">
                      Discovery step
                    </th>
                    <th className="px-5 py-4 font-display text-lg font-extrabold tracking-wide text-[#ebe2f7]">
                      Manual WhatsApp review
                    </th>
                    <th className="px-5 py-4 font-display text-lg font-extrabold tracking-wide text-[#f3cf5a]">
                      With RVM Solutions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-[#121014]/15 text-sm sm:text-base">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="hover:bg-[#fbf3e7] transition-colors">
                      <td className="px-5 py-4 font-bold text-[#121014]">{row.feature}</td>
                      <td className="px-5 py-4 text-[#4a4252]">
                        <span className="inline-flex items-start gap-2">
                          <Minus className="mt-1 h-4 w-4 text-[#8c7e99] shrink-0" aria-hidden="true" />
                          <span>{row.manual}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4 font-semibold text-emerald-950 bg-emerald-50/70 border-l-2 border-[#121014]/15">
                        <span className="inline-flex items-start gap-2">
                          <Check className="mt-1 h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                          <span>{row.rvm}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric 2-Column FAQ Split (Stands out from generic centered accordions) */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="no-print scroll-mt-28 border-t-[3px] border-[#121014] cream-dots"
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4 lg:sticky lg:top-24">
              <div className="poster-card plum-dots rounded-xl p-6 text-white">
                <TechMotionIcon variant="scanner" className="h-12 w-12 mb-3" />
                <p className="text-sm font-bold text-[#f3cf5a]">Quick answers</p>
                <h2
                  id="faq-heading"
                  className="font-display mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-white"
                >
                  Frequently asked questions
                </h2>
                <p className="mt-3 text-sm sm:text-base leading-6 text-[#ebe2f7]">
                  Straightforward answers on privacy, offline fallback, quote checking, mobile use,
                  and exports inside RVM Solutions.
                </p>
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="poster-card divide-y-2 divide-[#121014] overflow-hidden rounded-xl bg-white">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className={`flex w-full min-h-[60px] items-center justify-between gap-4 px-5 py-4 text-left transition-colors sm:px-6 ${
                          isOpen ? 'bg-[#f3cf5a]' : 'hover:bg-[#fbf3e7]'
                        }`}
                      >
                        <span className="font-display text-xl font-extrabold text-[#121014]">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`h-5 w-5 text-[#121014] transition-transform duration-200 shrink-0 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t-2 border-[#121014] bg-[#fffcf7] px-5 pb-5 pt-4 text-base leading-7 text-[#2b2530] sm:px-6">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
