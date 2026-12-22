export type RequirementStatus = 'confirmed' | 'unclear' | 'missing';

export type RequirementCategory =
  | 'goal'
  | 'deliverable'
  | 'feature'
  | 'deadline'
  | 'budget'
  | 'constraint'
  | 'content';

export type QuestionPriority = 'must_answer' | 'clarify_later';

export type AnalysisEngine = 'gemini' | 'rule_based';

export interface RequirementItem {
  id: string;
  category: RequirementCategory;
  status: RequirementStatus;
  text: string;
  sourceQuote: string | null;
  quoteVerified: boolean;
  note?: string;
}

export interface VagueTermFlag {
  id: string;
  term: string;
  sourceQuote: string;
  reason: string;
  suggestedQuestion: string;
}

export interface DeliverableItem {
  id: string;
  text: string;
  checked: boolean;
  status: RequirementStatus;
  sourceQuote: string | null;
}

export interface ClarificationQuestion {
  id: string;
  priority: QuestionPriority;
  category: string;
  question: string;
  whyItMatters: string;
  resolved: boolean;
  clientAnswer: string;
}

export interface OverviewSummary {
  projectTitle: string;
  summary: string;
  goal: string;
  deadline: string;
  budget: string;
  audience: string;
}

export interface BriefAnalysis {
  engine: AnalysisEngine;
  engineLabel: string;
  fallbackNotice?: string;
  analyzedAt: string;
  originalRequest: string;
  characterCount: number;
  wordCount: number;
  downgradedQuoteCount: number;
  overview: OverviewSummary;
  confirmed: RequirementItem[];
  unclear: RequirementItem[];
  missing: RequirementItem[];
  vagueTerms: VagueTermFlag[];
  deliverables: DeliverableItem[];
  questions: ClarificationQuestion[];
}

export interface AnalyzeApiRequest {
  text: string;
  mode?: 'auto' | 'rule_based';
}

export interface SampleRequest {
  id: string;
  title: string;
  context: string;
  imageUrl?: string;
  imageAlt?: string;
  imagePosition?: string;
  clientMessage: string;
  expectedHighlights: {
    confirmed: string[];
    unclear: string[];
    missing: string[];
  };
}
