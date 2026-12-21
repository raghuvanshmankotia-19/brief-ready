import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FilePlus2,
  HelpCircle,
  MessageSquare,
  Plus,
  Printer,
  RotateCcw,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  BriefAnalysis,
  ClarificationQuestion,
  QuestionPriority,
  RequirementCategory,
  RequirementItem,
  RequirementStatus,
} from '../types/brief.ts';
import {
  buildBriefMarkdown,
  buildClientQuestionsText,
  copyToClipboard,
  downloadTextFile,
  toSafeSlug,
} from '../utils/exportBrief.ts';
import { AutoReplyEmailCard } from './AutoReplyEmailCard.tsx';
import { ClientFollowUpModal } from './ClientFollowUpModal.tsx';
import { SourceViewer } from './SourceViewer.tsx';

interface ReviewWorkspaceProps {
  analysis: BriefAnalysis;
  onChange: (next: BriefAnalysis) => void;
  onReset: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: RequirementCategory; label: string }> = [
  { value: 'goal', label: 'Goal' },
  { value: 'deliverable', label: 'Deliverable' },
  { value: 'feature', label: 'Feature' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'budget', label: 'Budget' },
  { value: 'constraint', label: 'Constraint' },
  { value: 'content', label: 'Content' },
];

export function ReviewWorkspace({ analysis, onChange, onReset }: ReviewWorkspaceProps) {
  const [activeQuoteId, setActiveQuoteId] = useState<string | null>(null);
  const [copiedMode, setCopiedMode] = useState<'brief' | 'questions' | null>(null);
  const [newDeliverable, setNewDeliverable] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [newQuestionPriority, setNewQuestionPriority] = useState<QuestionPriority>('must_answer');
  const [addingSection, setAddingSection] = useState<RequirementStatus | null>(null);
  const [newItemText, setNewItemText] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<RequirementCategory>('feature');
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);

  const unresolvedCount = analysis.questions.filter((q) => !q.resolved).length;
  const completedDeliverables = analysis.deliverables.filter((d) => d.checked).length;
  const deliverablePercent =
    analysis.deliverables.length > 0
      ? Math.round((completedDeliverables / analysis.deliverables.length) * 100)
      : 0;

  function triggerCopyFeedback(mode: 'brief' | 'questions') {
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode((curr) => (curr === mode ? null : curr)), 2200);
  }

  async function handleCopyBrief() {
    const ok = await copyToClipboard(buildBriefMarkdown(analysis));
    if (ok) triggerCopyFeedback('brief');
  }

  async function handleCopyQuestions() {
    const ok = await copyToClipboard(buildClientQuestionsText(analysis));
    if (ok) triggerCopyFeedback('questions');
  }

  function handleDownloadMarkdown() {
    const slug = toSafeSlug(analysis.overview.projectTitle);
    downloadTextFile(`${slug}-brief.md`, buildBriefMarkdown(analysis), 'text/markdown;charset=utf-8');
  }

  function updateOverviewField(field: keyof BriefAnalysis['overview'], value: string) {
    onChange({
      ...analysis,
      overview: {
        ...analysis.overview,
        [field]: value,
      },
    });
  }

  function updateRequirementText(status: RequirementStatus, id: string, text: string) {
    onChange({
      ...analysis,
      [status]: analysis[status].map((item) => (item.id === id ? { ...item, text } : item)),
    });
  }

  function deleteRequirement(status: RequirementStatus, id: string) {
    onChange({
      ...analysis,
      [status]: analysis[status].filter((item) => item.id !== id),
    });
  }

  function moveRequirement(from: RequirementStatus, to: RequirementStatus, item: RequirementItem) {
    if (from === to) return;
    const moved: RequirementItem = {
      ...item,
      status: to,
      sourceQuote: to === 'missing' ? null : item.sourceQuote,
    };
    onChange({
      ...analysis,
      [from]: analysis[from].filter((x) => x.id !== item.id),
      [to]: [...analysis[to], moved],
    });
  }

  function handleAddRequirement(status: RequirementStatus) {
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    const created: RequirementItem = {
      id: `manual-${Date.now()}`,
      category: newItemCategory,
      status,
      text: trimmed,
      sourceQuote: null,
      quoteVerified: false,
      note: 'Added manually during review.',
    };
    onChange({
      ...analysis,
      [status]: [...analysis[status], created],
    });
    setNewItemText('');
    setAddingSection(null);
  }

  function toggleDeliverable(id: string) {
    onChange({
      ...analysis,
      deliverables: analysis.deliverables.map((d) =>
        d.id === id ? { ...d, checked: !d.checked } : d,
      ),
    });
  }

  function updateDeliverableText(id: string, text: string) {
    onChange({
      ...analysis,
      deliverables: analysis.deliverables.map((d) => (d.id === id ? { ...d, text } : d)),
    });
  }

  function deleteDeliverable(id: string) {
    onChange({
      ...analysis,
      deliverables: analysis.deliverables.filter((d) => d.id !== id),
    });
  }

  function handleAddDeliverable(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newDeliverable.trim();
    if (!trimmed) return;
    onChange({
      ...analysis,
      deliverables: [
        ...analysis.deliverables,
        {
          id: `deliv-m-${Date.now()}`,
          text: trimmed,
          checked: false,
          status: 'confirmed',
          sourceQuote: null,
        },
      ],
    });
    setNewDeliverable('');
  }

  function updateQuestion(id: string, patch: Partial<ClarificationQuestion>) {
    onChange({
      ...analysis,
      questions: analysis.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    });
  }

  function deleteQuestion(id: string) {
    onChange({
      ...analysis,
      questions: analysis.questions.filter((q) => q.id !== id),
    });
  }

  function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    onChange({
      ...analysis,
      questions: [
        ...analysis.questions,
        {
          id: `q-m-${Date.now()}`,
          priority: newQuestionPriority,
          category: 'Custom',
          question: trimmed,
          whyItMatters: 'Added during brief review.',
          resolved: false,
          clientAnswer: '',
        },
      ],
    });
    setNewQuestion('');
  }

  function handleSelectHighlight(itemId: string) {
    setActiveQuoteId(itemId);
    const el = document.getElementById(`item-${itemId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  const mustAnswerQuestions = analysis.questions.filter((q) => q.priority === 'must_answer');
  const laterQuestions = analysis.questions.filter((q) => q.priority === 'clarify_later');

  function renderRequirementSection(
    status: RequirementStatus,
    title: string,
    subtitle: string,
    items: RequirementItem[],
    tone: 'green' | 'amber' | 'red',
  ) {
    const toneStyles = {
      green: {
        headerText: 'text-emerald-900',
        border: 'border-emerald-200',
        itemBg: 'bg-emerald-50/70',
        quoteText: 'text-emerald-950',
        icon: <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" aria-hidden="true" />,
      },
      amber: {
        headerText: 'text-amber-900',
        border: 'border-amber-200',
        itemBg: 'bg-amber-50/70',
        quoteText: 'text-amber-950',
        icon: <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0" aria-hidden="true" />,
      },
      red: {
        headerText: 'text-red-900',
        border: 'border-red-200',
        itemBg: 'bg-red-50/70',
        quoteText: 'text-red-950',
        icon: <XCircle className="h-5 w-5 text-red-700 shrink-0" aria-hidden="true" />,
      },
    }[tone];

    return (
      <section
        aria-labelledby={`heading-${status}`}
        className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h3
              id={`heading-${status}`}
              className={`font-display flex items-center gap-2 text-lg font-bold ${toneStyles.headerText}`}
            >
              {toneStyles.icon}
              <span>{title}</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-600">
                ({items.length})
              </span>
            </h3>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAddingSection(addingSection === status ? null : status);
              setNewItemText('');
            }}
            className="no-print inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add item
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {items.length === 0 ? (
            <p className="px-5 py-6 text-base text-slate-600">
              {status === 'confirmed'
                ? 'No explicitly confirmed items were found in the message yet. Check Unclear and Missing below.'
                : status === 'unclear'
                  ? 'No unclear details flagged.'
                  : 'No missing information flagged.'}
            </p>
          ) : (
            items.map((item) => {
              const isFocused = activeQuoteId === item.id;
              return (
                <div
                  key={item.id}
                  id={`item-${item.id}`}
                  onClick={() => {
                    if (item.sourceQuote) setActiveQuoteId(item.id);
                  }}
                  className={`px-5 py-4 transition-colors ${isFocused ? 'bg-slate-50 ring-2 ring-inset ring-teal-600' : ''}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900 capitalize">{item.category}</span>
                      {item.sourceQuote && item.quoteVerified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-emerald-800">Verbatim quote verified</span>
                        </>
                      )}
                      {item.sourceQuote && !item.quoteVerified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-amber-800">Needs quote check</span>
                        </>
                      )}
                    </div>
                    <div className="no-print flex items-center gap-2">
                      <label className="sr-only" htmlFor={`status-${item.id}`}>
                        Classification for requirement
                      </label>
                      <select
                        id={`status-${item.id}`}
                        value={status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          moveRequirement(status, e.target.value as RequirementStatus, item)
                        }
                        className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm font-medium text-slate-800 focus-visible:outline-2 focus-visible:outline-teal-700"
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="unclear">Unclear</option>
                        <option value="missing">Missing</option>
                      </select>
                      <button
                        type="button"
                        aria-label="Remove requirement"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteRequirement(status, item.id);
                        }}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <label className="sr-only" htmlFor={`text-${item.id}`}>
                    Requirement text
                  </label>
                  <input
                    id={`text-${item.id}`}
                    type="text"
                    value={item.text}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => updateRequirementText(status, item.id, e.target.value)}
                    className="mt-2 w-full rounded-lg border border-transparent bg-transparent px-2 py-1.5 -mx-2 text-base font-medium text-slate-950 transition-colors hover:border-slate-300 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />

                  {item.sourceQuote && (
                    <p
                      className={`mt-2 rounded-lg border ${toneStyles.border} ${toneStyles.itemBg} px-3.5 py-2 text-sm leading-6 ${toneStyles.quoteText}`}
                    >
                      <span className="font-semibold">Source phrase:</span> “{item.sourceQuote}”
                    </p>
                  )}

                  {item.note && (
                    <p className="mt-2 text-sm leading-6 text-slate-700">{item.note}</p>
                  )}
                </div>
              );
            })
          )}
        </div>

        {addingSection === status && (
          <div className="no-print border-t border-slate-200 bg-slate-50 px-5 py-4">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <select
                aria-label="New item category"
                value={newItemCategory}
                onChange={(e) => setNewItemCategory(e.target.value as RequirementCategory)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 sm:w-40"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newItemText}
                onChange={(e) => setNewItemText(e.target.value)}
                placeholder={`Add a ${status} requirement...`}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddRequirement(status)}
                className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
              >
                Save item
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }

  function renderQuestionGroup(title: string, description: string, list: ClarificationQuestion[], isBlocker: boolean) {
    return (
      <div className="space-y-3">
        <div>
          <h4 className={`font-display text-base font-bold ${isBlocker ? 'text-red-900' : 'text-slate-900'}`}>
            {title}
            <span className="ml-2 font-mono text-sm font-medium tabular-nums text-slate-600">
              ({list.length})
            </span>
          </h4>
          <p className="text-sm text-slate-600">{description}</p>
        </div>

        {list.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 px-4 py-4 text-sm text-slate-600">
            No questions in this group.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
            {list.map((q) => (
              <div
                key={q.id}
                className={`p-4 sm:p-5 transition-colors ${q.resolved ? 'bg-slate-50' : 'bg-white'}`}
              >
                <div className="flex items-start gap-3">
                  <input
                    id={`resolve-${q.id}`}
                    type="checkbox"
                    checked={q.resolved}
                    onChange={(e) => updateQuestion(q.id, { resolved: e.target.checked })}
                    className="mt-1 h-5 w-5 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
                      <label htmlFor={`resolve-${q.id}`} className="cursor-pointer font-semibold">
                        {q.category}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className={q.resolved ? 'text-emerald-800' : isBlocker ? 'text-red-800' : 'text-amber-800'}>
                          {q.resolved ? 'Resolved' : isBlocker ? 'Blocker' : 'Follow-up'}
                        </span>
                      </label>
                      <button
                        type="button"
                        aria-label="Delete question"
                        onClick={() => deleteQuestion(q.id)}
                        className="no-print min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <input
                      type="text"
                      aria-label="Clarification question text"
                      value={q.question}
                      onChange={(e) => updateQuestion(q.id, { question: e.target.value })}
                      className={`mt-1.5 w-full rounded-lg border border-transparent bg-transparent px-1.5 py-1 -mx-1.5 text-base font-medium focus:border-teal-600 focus:bg-white focus:outline-none ${
                        q.resolved ? 'text-slate-500 line-through' : 'text-slate-950'
                      }`}
                    />
                    <p className="mt-1 text-sm leading-6 text-slate-600">{q.whyItMatters}</p>

                    <div className="mt-3">
                      <label htmlFor={`ans-${q.id}`} className="sr-only">
                        Client answer note
                      </label>
                      <input
                        id={`ans-${q.id}`}
                        type="text"
                        value={q.clientAnswer}
                        onChange={(e) => updateQuestion(q.id, { clientAnswer: e.target.value })}
                        placeholder="Record client answer here (optional)..."
                        className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div id="results" className="space-y-6">
      {analysis.fallbackNotice && (
        <div
          role="status"
          className="no-print rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm leading-6 text-amber-950"
        >
          {analysis.fallbackNotice}
        </div>
      )}

      {analysis.downgradedQuoteCount > 0 && (
        <div
          role="status"
          className="no-print rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm leading-6 text-amber-950"
        >
          Quote check automatically moved{' '}
          <strong className="font-bold tabular-nums">{analysis.downgradedQuoteCount}</strong>{' '}
          item{analysis.downgradedQuoteCount === 1 ? '' : 's'} from Confirmed to Unclear because the
          cited phrase did not match the client message verbatim.
        </div>
      )}

      {/* Executive Results Header & Export Actions */}
      <div className="elevated-card overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 px-5 py-3.5 text-sm text-slate-200 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-white">Draft Project Brief</span>
            <span aria-hidden="true">·</span>
            <span>{analysis.engineLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{analysis.wordCount} words</span>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFollowUpModal(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-500 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Client Pop-up
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25 whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              New Request
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1">
              <label htmlFor="brief-title-input" className="sr-only">
                Project title
              </label>
              <input
                id="brief-title-input"
                type="text"
                value={analysis.overview.projectTitle}
                onChange={(e) => updateOverviewField('projectTitle', e.target.value)}
                className="font-display w-full rounded-lg border border-transparent bg-transparent px-1 -mx-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 hover:border-slate-300 focus:border-teal-600 focus:bg-slate-50 focus:outline-none"
              />
              <p className="mt-2 text-base leading-7 text-slate-700 max-w-2xl">
                {analysis.overview.summary}
              </p>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyBrief}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
              >
                {copiedMode === 'brief' ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Brief Copied
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
                    Copy Brief
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleCopyQuestions}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copiedMode === 'questions' ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    Copy Questions
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print / PDF
              </button>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-200 pt-5 sm:grid-cols-5">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5">
              <dt className="text-sm font-semibold text-emerald-900">Confirmed</dt>
              <dd className="font-mono mt-1 text-2xl font-bold tabular-nums text-emerald-950">
                {analysis.confirmed.length}
              </dd>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3.5">
              <dt className="text-sm font-semibold text-amber-900">Unclear</dt>
              <dd className="font-mono mt-1 text-2xl font-bold tabular-nums text-amber-950">
                {analysis.unclear.length}
              </dd>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/70 px-4 py-3.5">
              <dt className="text-sm font-semibold text-red-900">Missing</dt>
              <dd className="font-mono mt-1 text-2xl font-bold tabular-nums text-red-950">
                {analysis.missing.length}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
              <dt className="text-sm font-semibold text-slate-800">Vague terms</dt>
              <dd className="font-mono mt-1 text-2xl font-bold tabular-nums text-slate-950">
                {analysis.vagueTerms.length}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 col-span-2 sm:col-span-1">
              <dt className="text-sm font-semibold text-slate-800">Open questions</dt>
              <dd className="font-mono mt-1 text-2xl font-bold tabular-nums text-slate-950">
                {unresolvedCount}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Side-by-Side Traceability Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5">
          <SourceViewer
            analysis={analysis}
            activeQuoteId={activeQuoteId}
            onSelectHighlight={handleSelectHighlight}
          />
        </div>

        <div className="space-y-6 lg:col-span-7">
          {/* Editable Key Facts */}
          <section
            aria-labelledby="heading-overview"
            className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <h3 id="heading-overview" className="font-display text-lg font-bold text-slate-950">
              Key Project Details
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Unstated fields stay marked “To be confirmed” — BriefReady never guesses values.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ov-deadline" className="block text-sm font-semibold text-slate-800">
                  Deadline
                </label>
                <input
                  id="ov-deadline"
                  type="text"
                  value={analysis.overview.deadline}
                  onChange={(e) => updateOverviewField('deadline', e.target.value)}
                  className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3.5 py-2 text-base focus:border-teal-600 focus:outline-none ${
                    analysis.overview.deadline === 'To be confirmed'
                      ? 'border-red-300 bg-red-50/60 text-red-950 font-medium'
                      : 'border-slate-300 bg-white text-slate-950'
                  }`}
                />
              </div>
              <div>
                <label htmlFor="ov-budget" className="block text-sm font-semibold text-slate-800">
                  Budget
                </label>
                <input
                  id="ov-budget"
                  type="text"
                  value={analysis.overview.budget}
                  onChange={(e) => updateOverviewField('budget', e.target.value)}
                  className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3.5 py-2 text-base focus:border-teal-600 focus:outline-none ${
                    analysis.overview.budget === 'To be confirmed'
                      ? 'border-red-300 bg-red-50/60 text-red-950 font-medium'
                      : 'border-slate-300 bg-white text-slate-950'
                  }`}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ov-goal" className="block text-sm font-semibold text-slate-800">
                  Stated Goal
                </label>
                <input
                  id="ov-goal"
                  type="text"
                  value={analysis.overview.goal}
                  onChange={(e) => updateOverviewField('goal', e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-950 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ov-audience" className="block text-sm font-semibold text-slate-800">
                  Target Audience
                </label>
                <input
                  id="ov-audience"
                  type="text"
                  value={analysis.overview.audience}
                  onChange={(e) => updateOverviewField('audience', e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-950 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {renderRequirementSection(
            'confirmed',
            'Confirmed Requirements',
            'Explicitly stated items backed by exact quotes from the client message.',
            analysis.confirmed,
            'green',
          )}

          {renderRequirementSection(
            'unclear',
            'Unclear Details',
            'Ambiguous wording, subjective expectations, or tentative features requiring clarification.',
            analysis.unclear,
            'amber',
          )}

          {analysis.vagueTerms.length > 0 && (
            <section
              aria-labelledby="heading-vague"
              className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white overflow-hidden"
            >
              <div className="border-b border-slate-200 px-5 py-4">
                <h3 id="heading-vague" className="font-display flex items-center gap-2 text-lg font-bold text-amber-900">
                  <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>Flagged Vague Terms</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-600">
                    ({analysis.vagueTerms.length})
                  </span>
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Tap any term to locate it inside the original client message.
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {analysis.vagueTerms.map((term) => (
                  <div
                    key={term.id}
                    id={`item-${term.id}`}
                    onClick={() => setActiveQuoteId(term.id)}
                    className={`cursor-pointer px-5 py-4 transition-colors hover:bg-amber-50/60 ${
                      activeQuoteId === term.id ? 'bg-amber-50 ring-2 ring-inset ring-amber-600' : ''
                    }`}
                  >
                    <p className="text-base font-bold text-slate-950">“{term.sourceQuote}”</p>
                    <p className="mt-1 text-sm leading-6 text-slate-700">{term.reason}</p>
                    <p className="mt-1.5 text-sm font-medium text-teal-900">
                      Ask the client: {term.suggestedQuestion}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {renderRequirementSection(
            'missing',
            'Missing Information',
            'Critical scope decisions not mentioned in the request — marked “To be confirmed”.',
            analysis.missing,
            'red',
          )}

          {/* Editable Deliverables Checklist */}
          <section
            aria-labelledby="heading-deliverables"
            className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white overflow-hidden"
          >
            <div className="border-b border-slate-200 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 id="heading-deliverables" className="font-display text-lg font-bold text-slate-950">
                    Editable Deliverables Checklist
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Check off, edit, add, or remove deliverables before signing off. Syncs automatically into the Auto-Reply Email below.
                  </p>
                </div>
                <span className="font-mono text-sm tabular-nums font-bold text-slate-900">
                  {completedDeliverables}/{analysis.deliverables.length} ({deliverablePercent}%)
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-teal-700 transition-all duration-300"
                  style={{ width: `${deliverablePercent}%` }}
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {analysis.deliverables.length === 0 ? (
                <p className="px-5 py-5 text-base text-slate-600">
                  No deliverables added yet. Use the field below to add one.
                </p>
              ) : (
                analysis.deliverables.map((d) => (
                  <div key={d.id} className="flex items-center gap-3 px-5 py-3.5">
                    <input
                      id={`deliv-chk-${d.id}`}
                      type="checkbox"
                      checked={d.checked}
                      onChange={() => toggleDeliverable(d.id)}
                      className="h-5 w-5 rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      aria-label="Deliverable item text"
                      value={d.text}
                      onChange={(e) => updateDeliverableText(d.id, e.target.value)}
                      className={`flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-base focus:border-teal-600 focus:bg-white focus:outline-none ${
                        d.checked ? 'text-slate-500 line-through' : 'text-slate-950 font-medium'
                      }`}
                    />
                    <span
                      className={`text-sm font-semibold whitespace-nowrap shrink-0 hidden sm:inline ${
                        d.status === 'confirmed'
                          ? 'text-emerald-800'
                          : d.status === 'unclear'
                            ? 'text-amber-800'
                            : 'text-red-800'
                      }`}
                    >
                      {d.status === 'confirmed'
                        ? 'Confirmed'
                        : d.status === 'unclear'
                          ? 'Unclear'
                          : 'Missing'}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove deliverable"
                      onClick={() => deleteDeliverable(d.id)}
                      className="no-print min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddDeliverable}
              className="no-print flex flex-col gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row"
            >
              <label htmlFor="new-deliverable-input" className="sr-only">
                Add deliverable
              </label>
              <input
                id="new-deliverable-input"
                type="text"
                value={newDeliverable}
                onChange={(e) => setNewDeliverable(e.target.value)}
                placeholder="Add another deliverable (e.g., Responsive Contact Page)..."
                className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-base text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Deliverable
              </button>
            </form>
          </section>

          {/* Prioritized Client Questions */}
          <section
            aria-labelledby="heading-questions"
            className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 id="heading-questions" className="font-display flex items-center gap-2 text-lg font-bold text-slate-950">
                  <HelpCircle className="h-5 w-5 text-teal-700 shrink-0" aria-hidden="true" />
                  <span>Prioritized Client Questions</span>
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Mark questions resolved as the client replies. Open questions automatically sync into the reply email below.
                </p>
              </div>
              <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowFollowUpModal(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Client Pop-up
                </button>
                <button
                  type="button"
                  onClick={handleCopyQuestions}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  {copiedMode === 'questions' ? 'Copied!' : 'Copy open'}
                </button>
              </div>
            </div>

            {renderQuestionGroup(
              'Must answer before starting',
              'Blockers affecting price, schedule, or core deliverables.',
              mustAnswerQuestions,
              true,
            )}

            {renderQuestionGroup(
              'Clarify later',
              'Helpful process and polish details you can confirm during kickoff.',
              laterQuestions,
              false,
            )}

            <form
              onSubmit={handleAddQuestion}
              className="no-print flex flex-col gap-2.5 border-t border-slate-200 pt-4 sm:flex-row"
            >
              <label htmlFor="new-question-priority" className="sr-only">
                Question priority
              </label>
              <select
                id="new-question-priority"
                value={newQuestionPriority}
                onChange={(e) => setNewQuestionPriority(e.target.value as QuestionPriority)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 sm:w-48"
              >
                <option value="must_answer">Must answer first</option>
                <option value="clarify_later">Clarify later</option>
              </select>
              <label htmlFor="new-question-input" className="sr-only">
                Add custom question
              </label>
              <input
                id="new-question-input"
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="Add a custom question for the client..."
                className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-base text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Question
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Full-Width Editable Auto-Reply Email Builder */}
      <AutoReplyEmailCard analysis={analysis} />

      <ClientFollowUpModal
        isOpen={showFollowUpModal}
        analysis={analysis}
        onClose={() => setShowFollowUpModal(false)}
      />
    </div>
  );
}
