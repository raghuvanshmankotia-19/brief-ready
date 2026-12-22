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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121014]/70 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="followup-modal-title"
      onClick={onClose}
    >
      <div
        className="poster-card flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="plum-dots flex items-start justify-between gap-4 border-b-[3px] border-[#121014] px-5 py-5 text-white sm:px-6">
          <div>
            <h2 id="followup-modal-title" className="font-display text-2xl font-extrabold tracking-tight text-[#f3cf5a]">
              Send Client Clarification Checklist
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#ebe2f7]">
              Share this polite, plain-English checklist so your client knows exactly what to confirm.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close follow-up modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border-2 border-white/30 text-white transition-colors hover:bg-[#ea6a47] hover:border-[#121014] shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#121014] bg-[#fbf3e7] px-5 py-3 sm:px-6">
          <div className="flex items-center gap-1.5 rounded-lg border-2 border-[#121014] bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setChannel('whatsapp');
                setCopied(false);
              }}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-2 text-sm font-bold transition-colors ${
                channel === 'whatsapp'
                  ? 'bg-[#361c4d] text-[#f3cf5a]'
                  : 'text-[#121014] hover:bg-[#fbf3e7]'
              }`}
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              💬 WhatsApp / Chat
            </button>
            <button
              type="button"
              onClick={() => {
                setChannel('email');
                setCopied(false);
              }}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-2 text-sm font-bold transition-colors ${
                channel === 'email'
                  ? 'bg-[#361c4d] text-[#f3cf5a]'
                  : 'text-[#121014] hover:bg-[#fbf3e7]'
              }`}
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              ✉️ Formal Email
            </button>
          </div>
          <span className="font-mono text-sm tabular-nums text-[#361c4d] font-bold">
            {analysis.questions.filter((q) => !q.resolved).length} open items
          </span>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#fffcf7] px-5 py-5 sm:px-6">
          {channel === 'email' && (
            <div className="mb-3 rounded-lg border-2 border-[#121014] bg-[#ebe2f7] px-4 py-2.5 text-sm text-[#121014]">
              <strong className="font-bold text-[#361c4d]">Subject:</strong>{' '}
              {emailContent.subject}
            </div>
          )}
          <div className="whitespace-pre-wrap rounded-lg border-2 border-[#121014] bg-white p-4 text-base leading-7 text-[#121014]">
            {channel === 'whatsapp' ? whatsappText : emailContent.body}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#121014] bg-[#fbf3e7] px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="poster-btn min-h-[44px] rounded-lg bg-white px-5 py-2 text-sm font-bold text-[#121014] hover:bg-[#ebe2f7]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="poster-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#ea6a47] px-5 py-2 text-sm font-bold text-white hover:bg-[#cf5230]"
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
