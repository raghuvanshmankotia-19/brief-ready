import { useEffect, useState } from 'react';
import { Check, ClipboardCopy, Mail, MessageSquare, X } from 'lucide-react';
import type { BriefAnalysis } from '../types/brief.ts';
import { buildClientQuestionsText, copyToClipboard } from '../utils/exportBrief.ts';

interface ClientFollowUpModalProps {
  isOpen: boolean;
  analysis: BriefAnalysis;
  onClose: () => void;
}

function buildFormalEmail(analysis: BriefAnalysis): { subject: string; body: string } {
  const openMust = analysis.questions.filter((q) => q.priority === 'must_answer' && !q.resolved);
  const openLater = analysis.questions.filter((q) => q.priority === 'clarify_later' && !q.resolved);

  const lines: string[] = [];
  lines.push('Hi,');
  lines.push('');
  lines.push(
    `Thank you for sharing the initial details for "${analysis.overview.projectTitle}". Before I prepare a fixed quote and realistic delivery timeline, I reviewed what is confirmed and listed a few quick clarifications so nothing gets missed.`,
  );
  lines.push('');

  if (analysis.missing.length > 0) {
    lines.push('Key items still marked "To be confirmed":');
    analysis.missing.slice(0, 5).forEach((m) => {
      lines.push(`• ${m.text.replace(/\s*—\s*To be confirmed$/i, '')}`);
    });
    lines.push('');
  }

  if (openMust.length > 0) {
    lines.push('Must confirm before we start:');
    openMust.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.question}`);
    });
    lines.push('');
  }

  if (openLater.length > 0) {
    lines.push('Helpful to clarify during kickoff:');
    openLater.forEach((q, idx) => {
      lines.push(`${openMust.length + idx + 1}. ${q.question}`);
    });
    lines.push('');
  }

  lines.push('Once you reply with these points, I will share the updated brief, timeline, and proposal.');
  lines.push('');
  lines.push('Best regards,');

  return {
    subject: `Quick clarifications before quoting — ${analysis.overview.projectTitle}`,
    body: lines.join('\n'),
  };
}

export function ClientFollowUpModal({ isOpen, analysis, onClose }: ClientFollowUpModalProps) {
  const [channel, setChannel] = useState<'whatsapp' | 'email'>('whatsapp');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const whatsappText = buildClientQuestionsText(analysis);
  const emailContent = buildFormalEmail(analysis);
  const copyPayload =
    channel === 'whatsapp'
      ? whatsappText
      : `Subject: ${emailContent.subject}\n\n${emailContent.body}`;

  async function handleCopy() {
    const ok = await copyToClipboard(copyPayload);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="followup-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 bg-slate-950 px-5 py-5 text-white sm:px-6">
          <div>
            <h2 id="followup-modal-title" className="font-display text-lg sm:text-xl font-bold tracking-tight">
              Send Client Clarification Checklist
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-300">
              Share this polite, plain-English checklist so your client knows exactly what to confirm.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close follow-up modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-200/80 p-1">
            <button
              type="button"
              onClick={() => {
                setChannel('whatsapp');
                setCopied(false);
              }}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                channel === 'whatsapp'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <MessageSquare className="h-4 w-4 text-teal-700" aria-hidden="true" />
              WhatsApp / Chat
            </button>
            <button
              type="button"
              onClick={() => {
                setChannel('email');
                setCopied(false);
              }}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                channel === 'email'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Mail className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Formal Email
            </button>
          </div>
          <span className="font-mono text-sm tabular-nums text-slate-600 font-medium">
            {analysis.questions.filter((q) => !q.resolved).length} open items
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {channel === 'email' && (
            <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800">
              <strong className="font-semibold text-slate-950">Subject:</strong>{' '}
              {emailContent.subject}
            </div>
          )}
          <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-base leading-7 text-slate-900">
            {channel === 'whatsapp' ? whatsappText : emailContent.body}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Copied to clipboard
              </>
            ) : (
              <>
                <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
                Copy {channel === 'whatsapp' ? 'WhatsApp Message' : 'Email Draft'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
