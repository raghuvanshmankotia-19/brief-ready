import { useEffect, useState } from 'react';
import { Check, ClipboardCopy, Download, Mail, RotateCcw } from 'lucide-react';
import type { BriefAnalysis } from '../types/brief.ts';
import { downloadTextFile, copyToClipboard, toSafeSlug } from '../utils/exportBrief.ts';

type ReplyTone = 'friendly' | 'professional' | 'firm';

interface AutoReplyEmailCardProps {
  analysis: BriefAnalysis;
}

function generateReplyDraft(
  analysis: BriefAnalysis,
  tone: ReplyTone,
  clientName: string,
  senderName: string,
  includeConfirmed: boolean,
  includeDeliverables: boolean,
  includeQuestions: boolean,
): { subject: string; body: string } {
  const title = analysis.overview.projectTitle || 'your project';
  const greetingName = clientName.trim() ? ` ${clientName.trim()}` : '';
  const signOffName = senderName.trim() || '[Your Name]';

  const subject =
    tone === 'friendly'
      ? `Quick questions before we start on ${title}`
      : tone === 'firm'
        ? `Scope confirmation required before quoting — ${title}`
        : `Clarifications & proposed deliverables — ${title}`;

  const lines: string[] = [];

  if (tone === 'friendly') {
    lines.push(`Hi${greetingName},`);
    lines.push('');
    lines.push(
      `Thanks so much for reaching out about ${title}! I reviewed everything you sent over and pulled together a quick summary so we're on the exact same page before quoting.`,
    );
  } else if (tone === 'firm') {
    lines.push(`Hello${greetingName},`);
    lines.push('');
    lines.push(
      `Thank you for sharing your request for ${title}. To provide a fixed quote and accurate delivery schedule with zero surprises later, we need the items below confirmed in writing before work begins.`,
    );
  } else {
    lines.push(`Hi${greetingName},`);
    lines.push('');
    lines.push(
      `Thank you for sending the details for ${title}. I have reviewed your message and organized what is confirmed, the current deliverables checklist, and a few open questions to finalize the proposal.`,
    );
  }

  if (includeConfirmed && analysis.confirmed.length > 0) {
    lines.push('');
    lines.push('Confirmed so far:');
    analysis.confirmed.slice(0, 6).forEach((item) => {
      lines.push(`• ${item.text}`);
    });
  }

  if (includeDeliverables && analysis.deliverables.length > 0) {
    lines.push('');
    lines.push('Proposed deliverables checklist (editable before sign-off):');
    analysis.deliverables.forEach((d) => {
      const box = d.checked ? '[x]' : '[ ]';
      lines.push(`${box} ${d.text}`);
    });
  }

  const openMust = analysis.questions.filter((q) => q.priority === 'must_answer' && !q.resolved);
  const openLater = analysis.questions.filter((q) => q.priority === 'clarify_later' && !q.resolved);

  if (includeQuestions) {
    if (openMust.length > 0) {
      lines.push('');
      lines.push('Please confirm before we start:');
      openMust.forEach((q, idx) => {
        lines.push(`${idx + 1}. ${q.question}`);
      });
    }

    if (openLater.length > 0) {
      lines.push('');
      lines.push('Helpful to clarify next:');
      openLater.forEach((q, idx) => {
        lines.push(`${openMust.length + idx + 1}. ${q.question}`);
      });
    }

    if (openMust.length === 0 && openLater.length === 0) {
      lines.push('');
      lines.push('All key clarification questions are already resolved — ready to share the final quote and kickoff dates.');
    }
  }

  lines.push('');
  if (tone === 'friendly') {
    lines.push('Once you reply to these points, I’ll send over the exact timeline and quote. Looking forward to working together!');
    lines.push('');
    lines.push(`Best,`);
  } else if (tone === 'firm') {
    lines.push('Please note that any features outside the confirmed list above will be quoted separately as Phase 2. Once confirmed, I will issue the final agreement and start date.');
    lines.push('');
    lines.push('Regards,');
  } else {
    lines.push('As soon as these points are confirmed, I will send the finalized project brief, schedule, and proposal.');
    lines.push('');
    lines.push('Best regards,');
  }
  lines.push(signOffName);

  return { subject, body: lines.join('\n') };
}

export function AutoReplyEmailCard({ analysis }: AutoReplyEmailCardProps) {
  const [tone, setTone] = useState<ReplyTone>('professional');
  const [clientName, setClientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [includeConfirmed, setIncludeConfirmed] = useState(true);
  const [includeDeliverables, setIncludeDeliverables] = useState(true);
  const [includeQuestions, setIncludeQuestions] = useState(true);

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isCustomEdited, setIsCustomEdited] = useState(false);
  const [copiedState, setCopiedState] = useState<'subject' | 'all' | null>(null);

  useEffect(() => {
    if (isCustomEdited) return;
    const draft = generateReplyDraft(
      analysis,
      tone,
      clientName,
      senderName,
      includeConfirmed,
      includeDeliverables,
      includeQuestions,
    );
    setSubject(draft.subject);
    setBody(draft.body);
  }, [
    analysis,
    tone,
    clientName,
    senderName,
    includeConfirmed,
    includeDeliverables,
    includeQuestions,
    isCustomEdited,
  ]);

  function handleRegenerate() {
    setIsCustomEdited(false);
    const draft = generateReplyDraft(
      analysis,
      tone,
      clientName,
      senderName,
      includeConfirmed,
      includeDeliverables,
      includeQuestions,
    );
    setSubject(draft.subject);
    setBody(draft.body);
  }

  async function handleCopySubject() {
    const ok = await copyToClipboard(subject);
    if (ok) {
      setCopiedState('subject');
      setTimeout(() => setCopiedState(null), 2000);
    }
  }

  async function handleCopyAll() {
    const ok = await copyToClipboard(`Subject: ${subject}\n\n${body}`);
    if (ok) {
      setCopiedState('all');
      setTimeout(() => setCopiedState(null), 2000);
    }
  }

  function handleDownloadTxt() {
    const slug = toSafeSlug(analysis.overview.projectTitle);
    downloadTextFile(
      `${slug}-client-reply.txt`,
      `Subject: ${subject}\n\n${body}`,
      'text/plain;charset=utf-8',
    );
  }

  const toneButtons: Array<{ id: ReplyTone; label: string }> = [
    { id: 'friendly', label: 'Friendly' },
    { id: 'professional', label: 'Professional' },
    { id: 'firm', label: 'Firm Scope' },
  ];

  return (
    <section
      aria-labelledby="heading-auto-reply"
      className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white overflow-hidden"
    >
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3
              id="heading-auto-reply"
              className="font-display flex items-center gap-2 text-lg font-bold text-slate-950"
            >
              <Mail className="h-5 w-5 text-teal-700 shrink-0" aria-hidden="true" />
              Auto-Reply Email Builder
            </h3>
            <p className="mt-1 text-sm text-slate-700">
              Automatically builds a ready-to-send reply email using your confirmed scope, deliverables checklist, and open questions. Edit freely before copying.
            </p>
          </div>
          {isCustomEdited && (
            <button
              type="button"
              onClick={handleRegenerate}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Sync from Brief
            </button>
          )}
        </div>

        {/* Tone Selector & Names */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <span className="block text-sm font-semibold text-slate-800 mb-1.5">Email tone</span>
            <div className="flex rounded-xl bg-slate-200/80 p-1 gap-1">
              {toneButtons.map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    setTone(btn.id);
                    setIsCustomEdited(false);
                  }}
                  className={`flex-1 rounded-lg px-2 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    tone === btn.id
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-700 hover:text-slate-950'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="reply-client-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Client name (optional)
            </label>
            <input
              id="reply-client-name"
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g., Aman"
              className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <label htmlFor="reply-sender-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Your name (optional)
            </label>
            <input
              id="reply-sender-name"
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="e.g., Raghuvansh"
              className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
            />
          </div>
        </div>

        {/* Include toggles */}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-800">
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={includeConfirmed}
              onChange={(e) => {
                setIncludeConfirmed(e.target.checked);
                setIsCustomEdited(false);
              }}
              className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            Include confirmed scope
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={includeDeliverables}
              onChange={(e) => {
                setIncludeDeliverables(e.target.checked);
                setIsCustomEdited(false);
              }}
              className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            Include deliverables checklist
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={includeQuestions}
              onChange={(e) => {
                setIncludeQuestions(e.target.checked);
                setIsCustomEdited(false);
              }}
              className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            Include open questions
          </label>
        </div>
      </div>

      {/* Editable Subject & Body */}
      <div className="p-5 sm:p-6 space-y-4">
        <div>
          <label htmlFor="reply-subject" className="block text-sm font-semibold text-slate-800 mb-1.5">
            Email subject
          </label>
          <input
            id="reply-subject"
            type="text"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setIsCustomEdited(true);
            }}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50/60 px-4 py-2.5 text-base font-medium text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div>
          <label htmlFor="reply-body" className="block text-sm font-semibold text-slate-800 mb-1.5">
            Email message (editable)
          </label>
          <textarea
            id="reply-body"
            rows={11}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setIsCustomEdited(true);
            }}
            className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50/60 px-4 py-3.5 text-base leading-7 text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div className="no-print flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm sm:text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 whitespace-nowrap"
          >
            {copiedState === 'all' ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Full Email Copied
              </>
            ) : (
              <>
                <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
                Copy Full Email
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopySubject}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm sm:text-[15px] font-semibold text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            {copiedState === 'subject' ? 'Subject Copied!' : 'Copy Subject'}
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm sm:text-[15px] font-semibold text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download .txt
          </button>
        </div>
      </div>
    </section>
  );
}
