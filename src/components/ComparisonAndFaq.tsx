import { useState } from 'react';
import { Check, ChevronDown, Minus } from 'lucide-react';

const COMPARISON_ROWS = [
  {
    feature: 'Time to turn a raw chat into a draft brief',
    manual: '20–30 minutes manually copying notes',
    briefready: 'Under 2 minutes with one paste',
  },
  {
    feature: 'Source phrase traceability',
    manual: 'Easy to misquote or overlook wording',
    briefready: 'Verbatim inline highlights synced side-by-side',
  },
  {
    feature: 'Risk of invented deadlines or budgets',
    manual: 'Assumptions sneak into proposals',
    briefready: 'Strict quote check marks unstated items “To be confirmed”',
  },
  {
    feature: 'Vague terms (modern, quick, simple, jaldi)',
    manual: 'Often missed until mid-project rework',
    briefready: 'Flagged automatically with clarifying questions',
  },
  {
    feature: 'Client follow-up email & checklist',
    manual: 'Written from scratch for every lead',
    briefready: 'Auto-built in Friendly, Professional, or Firm Scope tone',
  },
  {
    feature: 'Hinglish / mixed English-Hindi chats',
    manual: 'Generic tools miss informal cues',
    briefready: 'Built-in detection for common Hinglish scope wording',
  },
];

const USE_CASES = [
  {
    role: 'Freelance Developers & Designers',
    detail:
      'Review informal WhatsApp or email leads right before quoting so scope boundaries, page counts, and revision limits are crystal clear.',
    cardClass: 'bg-[#361c4d] text-white',
    titleClass: 'text-[#f3cf5a]',
    bodyClass: 'text-[#f5effc]',
  },
  {
    role: 'Small Web & Product Studios',
    detail:
      'Standardize client discovery across team members with exportable Markdown briefs, JSON records, and formatted jsPDF checklists.',
    cardClass: 'bg-[#ea6a47] text-white',
    titleClass: 'text-white',
    bodyClass: 'text-[#fff7f4]',
  },
  {
    role: 'Student Builders & Campus Teams',
    detail:
      'Handle local business and startup requests professionally without complicated onboarding tools, logins, or paid software overhead.',
    cardClass: 'bg-[#f3cf5a] text-[#121014]',
    titleClass: 'text-[#361c4d]',
    bodyClass: 'text-[#1f1b24]',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Does BriefReady save or share my client messages?',
    a: 'No. Client requests are processed strictly in memory and are never written to a database, logged to disk, or saved in browser storage. Session draft switching clears automatically when you close or refresh the tab.',
  },
  {
    q: 'Does it still work without an AI API key?',
    a: 'Yes. BriefReady includes a deterministic rule-based analyzer that runs even without an external AI key, covering requirement extraction, English and Hinglish vague-term detection, missing-decision checks, deliverables, and auto-reply email drafting.',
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
    a: 'Yes. BriefReady uses a responsive layout with 15px–16px readable text, 44px+ touch buttons, and direct sticky navigation links so both freelancers and clients can review briefs comfortably on phones and laptops.',
  },
  {
    q: 'Are any API keys or secrets exposed to Chrome DevTools?',
    a: 'No. All server secrets live exclusively in server-side environment variables inside Express / Vercel serverless functions. Frontend bundles contain zero API keys, passwords, or private credentials.',
  },
];

export function ComparisonAndFaq() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* Who It's Built For (Poster Color-Block Triad) + Manual vs BriefReady Comparison */}
      <section
        id="comparison"
        aria-labelledby="comparison-heading"
        className="no-print scroll-mt-28 border-t-[3px] border-[#121014] bg-[#faf2e6]"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 space-y-12">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {USE_CASES.map((item) => (
              <div
                key={item.role}
                className={`poster-card rounded-xl p-6 ${item.cardClass}`}
              >
                <h3 className={`font-display text-2xl font-extrabold tracking-tight ${item.titleClass}`}>
                  {item.role}
                </h3>
                <p className={`mt-2.5 text-base leading-7 font-medium ${item.bodyClass}`}>
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-5">
            <div className="max-w-2xl">
              <p className="text-sm font-bold text-[#cf5230]">Workflow comparison</p>
              <h2
                id="comparison-heading"
                className="font-display mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#121014]"
              >
                Why teams replace guesswork with BriefReady
              </h2>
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
                      With BriefReady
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
                          <span>{row.briefready}</span>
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

      {/* Commercial FAQ Accordion */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="no-print scroll-mt-28 border-t-[3px] border-[#121014] cream-dots"
      >
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20 space-y-8">
          <div className="text-center">
            <p className="text-sm font-bold text-[#361c4d]">Common questions</p>
            <h2
              id="faq-heading"
              className="font-display mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#121014]"
            >
              Frequently asked questions
            </h2>
          </div>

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
                      isOpen ? 'bg-[#ebe2f7]' : 'hover:bg-[#fbf3e7]'
                    }`}
                  >
                    <span className="font-display text-xl font-extrabold text-[#121014]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 text-[#361c4d] transition-transform duration-200 shrink-0 ${
                        isOpen ? 'rotate-180 text-[#ea6a47]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t-2 border-[#121014]/20 bg-[#fffcf7] px-5 pb-5 pt-4 text-base leading-7 text-[#2b2530] sm:px-6">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
