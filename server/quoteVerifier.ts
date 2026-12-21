import type {
  BriefAnalysis,
  ClarificationQuestion,
  DeliverableItem,
  RequirementCategory,
  RequirementItem,
  VagueTermFlag,
} from '../src/types/brief.ts';

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function normalizeForMatch(value: string): string {
  return normalizeWhitespace(value)
    .toLowerCase()
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/^["'\s]+|["'\s]+$/g, '');
}

/**
 * Deterministic Quote-Verification Guardrail:
 * Checks whether a cited sourceQuote literally appears inside the original
 * client message (case-insensitive, normalized whitespace). Prevents invented
 * or paraphrased AI claims from ever being labeled Confirmed.
 */
export function verifyQuoteInSource(originalText: string, quote: string | null | undefined): boolean {
  if (!quote || typeof quote !== 'string') return false;
  const cleanedQuote = normalizeForMatch(quote);
  if (cleanedQuote.length < 2) return false;
  const cleanedSource = normalizeForMatch(originalText);
  return cleanedSource.includes(cleanedQuote);
}

/**
 * Returns the exact substring from the original text matching the quote
 * so inline highlighting uses exact original casing and punctuation.
 */
export function findExactQuoteSpan(originalText: string, quote: string): string | null {
  if (!quote || !quote.trim()) return null;
  const lowerSource = originalText.toLowerCase();
  const lowerQuote = quote.trim().toLowerCase();
  const directIdx = lowerSource.indexOf(lowerQuote);
  if (directIdx !== -1) {
    return originalText.slice(directIdx, directIdx + quote.trim().length);
  }
  const tokens = quote.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;
  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
  const match = new RegExp(escaped, 'i').exec(originalText);
  return match ? match[0] : null;
}

function cleanId(prefix: string, index: number): string {
  return `${prefix}-${index + 1}`;
}

const VALID_CATEGORIES: ReadonlySet<string> = new Set<RequirementCategory>([
  'goal',
  'deliverable',
  'feature',
  'deadline',
  'budget',
  'constraint',
  'content',
]);

function coerceCategory(raw: unknown): RequirementCategory {
  if (typeof raw === 'string' && VALID_CATEGORIES.has(raw.toLowerCase())) {
    return raw.toLowerCase() as RequirementCategory;
  }
  return 'feature';
}

function coerceString(raw: unknown, fallback = 'To be confirmed'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 600) : fallback;
}

export interface RawAnalysisPayload {
  overview?: {
    projectTitle?: unknown;
    summary?: unknown;
    goal?: unknown;
    deadline?: unknown;
    budget?: unknown;
    audience?: unknown;
  };
  confirmed?: Array<{
    category?: unknown;
    text?: unknown;
    sourceQuote?: unknown;
    note?: unknown;
  }>;
  unclear?: Array<{
    category?: unknown;
    text?: unknown;
    sourceQuote?: unknown;
    note?: unknown;
  }>;
  missing?: Array<{
    category?: unknown;
    text?: unknown;
    note?: unknown;
  }>;
  vagueTerms?: Array<{
    term?: unknown;
    sourceQuote?: unknown;
    reason?: unknown;
    suggestedQuestion?: unknown;
  }>;
  deliverables?: Array<{
    text?: unknown;
    status?: unknown;
    sourceQuote?: unknown;
  }>;
  questions?: Array<{
    priority?: unknown;
    category?: unknown;
    question?: unknown;
    whyItMatters?: unknown;
  }>;
}

/**
 * Validates and verifies every item from an AI response against the original
 * pasted client text. Any Confirmed item whose quote cannot be verified
 * verbatim is automatically downgraded to Unclear.
 */
export function verifyAndNormalizeAnalysis(
  originalText: string,
  payload: RawAnalysisPayload,
  engine: 'gemini' | 'rule_based',
  engineLabel: string,
  fallbackNotice?: string,
): BriefAnalysis {
  let downgradedQuoteCount = 0;
  const confirmed: RequirementItem[] = [];
  const unclear: RequirementItem[] = [];
  const missing: RequirementItem[] = [];

  const rawConfirmed = Array.isArray(payload.confirmed) ? payload.confirmed : [];
  rawConfirmed.forEach((entry, idx) => {
    const text = coerceString(entry?.text, '');
    if (!text) return;
    const rawQuote = typeof entry?.sourceQuote === 'string' ? entry.sourceQuote.trim() : null;
    const verified = verifyQuoteInSource(originalText, rawQuote);
    const exactSpan = rawQuote && verified ? (findExactQuoteSpan(originalText, rawQuote) ?? rawQuote) : rawQuote;

    if (verified && exactSpan) {
      confirmed.push({
        id: cleanId('conf', idx),
        category: coerceCategory(entry?.category),
        status: 'confirmed',
        text,
        sourceQuote: exactSpan,
        quoteVerified: true,
        note: typeof entry?.note === 'string' ? entry.note.trim().slice(0, 300) : undefined,
      });
    } else {
      downgradedQuoteCount += 1;
      unclear.push({
        id: cleanId('unc-dg', idx),
        category: coerceCategory(entry?.category),
        status: 'unclear',
        text,
        sourceQuote: exactSpan || null,
        quoteVerified: false,
        note: 'Quote could not be verified verbatim in the original message. Moved from Confirmed to Unclear for manual review.',
      });
    }
  });

  const rawUnclear = Array.isArray(payload.unclear) ? payload.unclear : [];
  rawUnclear.forEach((entry, idx) => {
    const text = coerceString(entry?.text, '');
    if (!text) return;
    const rawQuote = typeof entry?.sourceQuote === 'string' ? entry.sourceQuote.trim() : null;
    const verified = verifyQuoteInSource(originalText, rawQuote);
    const exactSpan = rawQuote && verified ? (findExactQuoteSpan(originalText, rawQuote) ?? rawQuote) : null;

    unclear.push({
      id: cleanId('unc', idx),
      category: coerceCategory(entry?.category),
      status: 'unclear',
      text,
      sourceQuote: exactSpan,
      quoteVerified: verified,
      note:
        typeof entry?.note === 'string' && entry.note.trim()
          ? entry.note.trim().slice(0, 300)
          : !verified && rawQuote
            ? 'Cited phrase did not match the original text verbatim.'
            : undefined,
    });
  });

  const rawMissing = Array.isArray(payload.missing) ? payload.missing : [];
  rawMissing.forEach((entry, idx) => {
    const text = coerceString(entry?.text, '');
    if (!text) return;
    missing.push({
      id: cleanId('miss', idx),
      category: coerceCategory(entry?.category),
      status: 'missing',
      text,
      sourceQuote: null,
      quoteVerified: false,
      note: typeof entry?.note === 'string' ? entry.note.trim().slice(0, 300) : undefined,
    });
  });

  const seenTerms = new Set<string>();
  const vagueTerms: VagueTermFlag[] = [];
  const rawVague = Array.isArray(payload.vagueTerms) ? payload.vagueTerms : [];
  rawVague.forEach((entry, idx) => {
    const term = coerceString(entry?.term, '');
    if (!term) return;
    const lowerTerm = term.toLowerCase();
    if (seenTerms.has(lowerTerm)) return;

    const rawQuote = typeof entry?.sourceQuote === 'string' ? entry.sourceQuote.trim() : term;
    const verifiedQuote = verifyQuoteInSource(originalText, rawQuote)
      ? (findExactQuoteSpan(originalText, rawQuote) ?? rawQuote)
      : verifyQuoteInSource(originalText, term)
        ? (findExactQuoteSpan(originalText, term) ?? term)
        : null;

    if (!verifiedQuote) return;
    seenTerms.add(lowerTerm);
    vagueTerms.push({
      id: cleanId('vague', idx),
      term,
      sourceQuote: verifiedQuote,
      reason: coerceString(entry?.reason, 'Subjective term that different people interpret differently.'),
      suggestedQuestion: coerceString(
        entry?.suggestedQuestion,
        `What does "${term}" mean specifically for this project (for example, reference sites or measurable criteria)?`,
      ),
    });
  });

  const deliverables: DeliverableItem[] = [];
  const rawDeliverables = Array.isArray(payload.deliverables) ? payload.deliverables : [];
  rawDeliverables.forEach((entry, idx) => {
    const text = coerceString(entry?.text, '');
    if (!text) return;
    const rawQuote = typeof entry?.sourceQuote === 'string' ? entry.sourceQuote.trim() : null;
    const verified = verifyQuoteInSource(originalText, rawQuote);
    const exactSpan = rawQuote && verified ? (findExactQuoteSpan(originalText, rawQuote) ?? rawQuote) : null;
    const requestedStatus =
      entry?.status === 'confirmed' || entry?.status === 'unclear' || entry?.status === 'missing'
        ? entry.status
        : 'unclear';
    const finalStatus = requestedStatus === 'confirmed' && !verified ? 'unclear' : requestedStatus;

    deliverables.push({
      id: cleanId('deliv', idx),
      text,
      checked: false,
      status: finalStatus,
      sourceQuote: exactSpan,
    });
  });

  const questions: ClarificationQuestion[] = [];
  const rawQuestions = Array.isArray(payload.questions) ? payload.questions : [];
  rawQuestions.forEach((entry, idx) => {
    const question = coerceString(entry?.question, '');
    if (!question) return;
    const priority = entry?.priority === 'must_answer' ? 'must_answer' : 'clarify_later';
    questions.push({
      id: cleanId('q', idx),
      priority,
      category: coerceString(entry?.category, 'Scope'),
      question,
      whyItMatters: coerceString(entry?.whyItMatters, 'Prevents rework and misaligned expectations.'),
      resolved: false,
      clientAnswer: '',
    });
  });

  // Sort questions so Must Answer blockers always come first
  questions.sort((a, b) => {
    if (a.priority === b.priority) return 0;
    return a.priority === 'must_answer' ? -1 : 1;
  });

  // Guard against invented deadlines or budgets in overview when missing from confirmed items
  const hasConfirmedDeadline = confirmed.some((item) => item.category === 'deadline');
  const hasConfirmedBudget = confirmed.some((item) => item.category === 'budget');

  const rawOverview = payload.overview ?? {};
  const overview = {
    projectTitle: coerceString(rawOverview.projectTitle, 'Untitled Client Request'),
    summary: coerceString(rawOverview.summary, 'Draft project brief extracted from client message.'),
    goal: coerceString(rawOverview.goal, 'To be confirmed'),
    deadline: hasConfirmedDeadline
      ? coerceString(rawOverview.deadline, 'To be confirmed')
      : (() => {
          const val = coerceString(rawOverview.deadline, 'To be confirmed');
          return val !== 'To be confirmed' && verifyQuoteInSource(originalText, val) ? val : 'To be confirmed';
        })(),
    budget: hasConfirmedBudget
      ? coerceString(rawOverview.budget, 'To be confirmed')
      : (() => {
          const val = coerceString(rawOverview.budget, 'To be confirmed');
          return val !== 'To be confirmed' && verifyQuoteInSource(originalText, val) ? val : 'To be confirmed';
        })(),
    audience: coerceString(rawOverview.audience, 'To be confirmed'),
  };

  const wordCount = originalText.trim().split(/\s+/).filter(Boolean).length;

  return {
    engine,
    engineLabel,
    fallbackNotice,
    analyzedAt: new Date().toISOString(),
    originalRequest: originalText,
    characterCount: originalText.length,
    wordCount,
    downgradedQuoteCount,
    overview,
    confirmed,
    unclear,
    missing,
    vagueTerms,
    deliverables,
    questions,
  };
}
