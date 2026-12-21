import type { BriefAnalysis } from '../src/types/brief.ts';
import { verifyAndNormalizeAnalysis } from './quoteVerifier.ts';

interface VaguePattern {
  regex: RegExp;
  label: string;
  reason: string;
  question: string;
}

const VAGUE_PATTERNS: VaguePattern[] = [
  {
    regex: /\bmodern\b/gi,
    label: 'modern',
    reason: 'Subjective aesthetic term; clients often picture completely different styles.',
    question: 'Could you share 2–3 reference websites whose visual style feels right to you?',
  },
  {
    regex: /\bclean(?:\s+design|\s+look|\s+ui|\s+layout)?\b/gi,
    label: 'clean',
    reason: 'Open to interpretation regarding whitespace, typography, and layout density.',
    question: 'When you say "clean", do you prefer minimalist single-column layouts or structured cards with more detail?',
  },
  {
    regex: /\bsimple\b/gi,
    label: 'simple',
    reason: 'Can hide complex functionality behind plain wording (e.g., "simple checkout" or "simple dashboard").',
    question: 'Which exact steps or screens should be included so we agree on what "simple" covers?',
  },
  {
    regex: /\bquick(?:ly)?\b/gi,
    label: 'quick / quickly',
    reason: 'No calendar deadline is specified — "quick" can mean 48 hours or 3 weeks.',
    question: 'What exact target date do you need this launched, and is there a firm event or deadline tied to it?',
  },
  {
    regex: /\bfast\b/gi,
    label: 'fast',
    reason: 'Unclear whether "fast" refers to delivery timeline or page load performance.',
    question: 'By "fast", do you mean a quick delivery date, fast loading speed, or both? Please specify targets.',
  },
  {
    regex: /\buser[\s-]friendly\b/gi,
    label: 'user friendly',
    reason: 'Broad quality goal without defining who the users are or key usability flows.',
    question: 'Who is your primary audience (e.g., mobile shoppers, senior citizens, staff), and what is the main action they must complete?',
  },
  {
    regex: /\basap\b/gi,
    label: 'ASAP',
    reason: 'Urgent wording without a concrete date creates schedule risk and overtime misunderstandings.',
    question: 'What specific calendar date counts as "ASAP" for you, and can we ship a smaller first version if needed?',
  },
  {
    regex: /\bsoon\b/gi,
    label: 'soon',
    reason: 'No fixed launch date or milestone schedule defined.',
    question: 'Which week or specific date are you aiming to go live?',
  },
  {
    regex: /\baffordable\b|\bbudget[\s-]friendly\b|\bcheap\b|\blow[\s-]cost\b|\bsasta\b|\breasonable\b/gi,
    label: 'affordable / budget-friendly',
    reason: 'Signals price sensitivity without naming an actual budget range.',
    question: 'What budget range have you allocated for this project so I can propose the right scope?',
  },
  {
    regex: /\bprofessional\b/gi,
    label: 'professional',
    reason: 'Stylistic expectation that varies by industry and brand tone.',
    question: 'Do you already have brand guidelines (logo, colors, fonts), or should visual identity be part of this scope?',
  },
  {
    regex: /\bnice\b|\bawesome\b|\bcool\b|\bbest\b|\bpremium\b|\battractive\b|\bachha\b|\bbadiya\b/gi,
    label: 'subjective quality term',
    reason: 'Describes desired impression without measurable acceptance criteria.',
    question: 'What specific outcome or example will tell you the final result meets this expectation?',
  },
  {
    regex: /\beasy(?:\s+to\s+use|\s+to\s+manage|\s+to\s+update)?\b/gi,
    label: 'easy to use / manage',
    reason: 'May imply an admin dashboard, CMS, or training handoff that changes project scope.',
    question: 'Will your team need to edit text, images, or products yourselves after launch (CMS/admin panel)?',
  },
  {
    regex: /\blike\s+(?:amazon|zomato|swiggy|airbnb|uber|netflix|flipkart|apple|stripe|notion)\b/gi,
    label: 'reference comparison',
    reason: 'Comparing a small project to a major platform introduces hidden enterprise scope.',
    question: 'Which specific part of that reference platform do you want (e.g., visual layout only, or actual booking/payment workflows)?',
  },
  {
    regex: /\bjaldi\b|\bturant\b/gi,
    label: 'jaldi (urgent)',
    reason: 'Hinglish urgency phrase without an explicit delivery date.',
    question: 'What exact date do you need this delivered?',
  },
  {
    regex: /\betc\.?\b|\band\s+(?:more|stuff|all\s+that|similar)\b/gi,
    label: 'open-ended scope ("etc.")',
    reason: 'Open-ended phrasing allows unquoted features to creep into the project later.',
    question: 'Could you list every feature you expect in this version instead of "etc." or "and more"?',
  },
  {
    regex: /\bnot\s+too\s+(?:expensive|heavy|big|complicated)\b/gi,
    label: 'relative limit',
    reason: 'Sets a vague boundary without a concrete number or feature cap.',
    question: 'What is the maximum budget or feature list you want to keep us inside?',
  },
  {
    regex: /\bfew\s+(?:pages|screens|sections|days)\b|\bsome\s+(?:pages|features|screens)\b/gi,
    label: 'uncounted quantity ("a few / some")',
    reason: 'Does not specify exact page, screen, or day counts needed to estimate effort.',
    question: 'Exactly how many pages/screens (and which ones) should be included?',
  },
  {
    regex: /\bsimilar\s+to\b|\bjaisa\b/gi,
    label: 'similarity reference',
    reason: 'References an existing product without naming which features must be copied vs. skipped.',
    question: 'Please share the exact link/example and list the specific features you need from it.',
  },
];

function splitSentences(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);
}

function detectProjectTitle(text: string): string {
  const lower = text.toLowerCase();
  if (/bakery|cake|pastry|cafe|coffee|restaurant|menu/.test(lower)) return 'Food & Hospitality Website';
  if (/dental|clinic|doctor|hospital|appointment|patient|health/.test(lower)) return 'Clinic & Appointment Platform';
  if (/e-?commerce|online\s+store|shop|cart|checkout|product\s+catalog|shopify|dukaan/.test(lower)) return 'E-Commerce Storefront';
  if (/landing\s+page|waitlist|launch\s+page|campaign|promo/.test(lower)) return 'Marketing Landing Page';
  if (/portfolio|personal\s+site|resume\s+site/.test(lower)) return 'Portfolio Website';
  if (/mobile\s+app|android|ios|flutter|react\s+native/.test(lower)) return 'Mobile Application';
  if (/dashboard|admin\s+panel|crm|portal|saas|analytics/.test(lower)) return 'Web Dashboard / Portal';
  if (/logo|brand\s+identity|brochure|poster|flyer/.test(lower)) return 'Brand & Design Package';
  if (/website|web\s+app|site|homepage|web\s+page/.test(lower)) return 'Website Development Project';
  return 'Client Project Brief';
}

function extractRegexQuote(sentences: string[], regex: RegExp): string | null {
  for (const sentence of sentences) {
    regex.lastIndex = 0;
    const match = regex.exec(sentence);
    if (match) {
      return sentence.length <= 220 ? sentence : match[0];
    }
  }
  return null;
}

/**
 * Deterministic, offline-safe rule-based analyzer.
 * Guarantees core analysis, vague-term detection, exact quote grounding,
 * zero hallucinated dates/budgets, and prioritized client questions even
 * when no Gemini API key is configured.
 */
export function runRuleBasedAnalysis(originalText: string): BriefAnalysis {
  const sentences = splitSentences(originalText);
  const lower = originalText.toLowerCase();

  const confirmed: Array<{ category: string; text: string; sourceQuote: string; note?: string }> = [];
  const unclear: Array<{ category: string; text: string; sourceQuote: string; note?: string }> = [];
  const missing: Array<{ category: string; text: string; note?: string }> = [];
  const vagueTerms: Array<{ term: string; sourceQuote: string; reason: string; suggestedQuestion: string }> = [];
  const deliverables: Array<{ text: string; status: 'confirmed' | 'unclear' | 'missing'; sourceQuote: string | null }> = [];
  const questions: Array<{ priority: 'must_answer' | 'clarify_later'; category: string; question: string; whyItMatters: string }> = [];

  const addedConfirmedQuotes = new Set<string>();
  const addedDeliverables = new Set<string>();

  const pushConfirmed = (
    category: string,
    text: string,
    sourceQuote: string,
    note?: string,
  ) => {
    const key = `${category}:${text.toLowerCase()}`;
    if (addedConfirmedQuotes.has(key)) return;
    addedConfirmedQuotes.add(key);
    confirmed.push({ category, text, sourceQuote, note });
  };

  const pushDeliverable = (text: string, status: 'confirmed' | 'unclear' | 'missing', sourceQuote: string | null) => {
    const key = text.toLowerCase();
    if (addedDeliverables.has(key)) return;
    addedDeliverables.add(key);
    deliverables.push({ text, status, sourceQuote });
  };

  // 1. Detect explicit deadline / timeline
  const deadlineRegex =
    /\b(?:by\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|by\s+\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|by\s+(?:next|this)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month)|within\s+\d+\s+(?:day|days|week|weeks|month|months)|in\s+\d+\s+(?:day|days|week|weeks|month|months)|deadline(?:\s+is)?\s+(?:[a-z]+\s+\d{1,2}(?:,?\s+\d{4})?|[^.,;\n]+)|launch(?:ing)?\s+(?:on|by)\s+(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|[^.,;\n]+)|before\s+(?:diwali|holi|christmas|new\s+year|easter|[a-z]+\s+\d{1,2}(?:,?\s+\d{4})?))\b/i;

  let extractedDeadline = 'To be confirmed';
  for (const sentence of sentences) {
    const m = sentence.match(deadlineRegex);
    if (m) {
      extractedDeadline = m[0].trim();
      pushConfirmed('deadline', `Timeline stated: ${m[0].trim()}`, m[0].trim());
      break;
    }
  }

  // 2. Detect explicit budget
  const budgetRegex =
    /(?:(?:\$|₹|rs\.?|inr|usd|eur|£|€)\s?\d[\d,]*(?:\.\d+)?(?:\s?[kKlL]|(?:\s?(?:lakh|lakhs|thousand|k)))?(?:\s*(?:-|to|–)\s*(?:\$|₹|rs\.?|inr|usd|eur|£|€)?\s?\d[\d,]*(?:\.\d+)?(?:\s?[kKlL]|(?:\s?(?:lakh|lakhs|thousand|k)))?)?|\b\d[\d,]*(?:\s?(?:k|K|lakh|lakhs|thousand))\s*(?:rupees|rs\.?|inr|usd|dollars|budget)\b|\bbudget(?:\s+is|\s+of|\s+around|\s*:\s*)\s*(?:\$|₹|rs\.?|inr|usd|eur|£|€)?\s?\d[\d,]*[kKlL]?(?:\s*(?:-|to|–)\s*(?:\$|₹|rs\.?|inr|usd|eur|£|€)?\s?\d[\d,]*[kKlL]?)?)/i;

  let extractedBudget = 'To be confirmed';
  for (const sentence of sentences) {
    const m = sentence.match(budgetRegex);
    if (m) {
      extractedBudget = m[0].trim();
      pushConfirmed('budget', `Budget stated: ${m[0].trim()}`, m[0].trim());
      break;
    }
  }

  // 3. Detect explicit deliverables / project type
  const deliverableDetectors: Array<{ regex: RegExp; label: string; deliverableText: string }> = [
    { regex: /\bwebsite\b|\bweb\s*site\b/i, label: 'Website build requested', deliverableText: 'Website pages and responsive layout' },
    { regex: /\blanding\s+page\b/i, label: 'Landing page requested', deliverableText: 'Single marketing landing page' },
    { regex: /\bmobile\s+app\b|\bandroid\s+app\b|\bios\s+app\b|\bapp\b/i, label: 'Application requested', deliverableText: 'Mobile / web application interface' },
    { regex: /\bonline\s+store\b|\be-?commerce\b|\bstorefront\b|\bshop\b/i, label: 'Online store / e-commerce requested', deliverableText: 'Product storefront and shopping flow' },
    { regex: /\blogo\b|\bbrand\s+identity\b/i, label: 'Logo or brand identity requested', deliverableText: 'Logo and brand asset package' },
    { regex: /\bdashboard\b|\badmin\s+panel\b/i, label: 'Dashboard / admin interface requested', deliverableText: 'Admin dashboard interface' },
    { regex: /\bredesign\b|\brevamp\b/i, label: 'Redesign of existing asset requested', deliverableText: 'Redesigned UI and layout templates' },
    { regex: /\bmenu\b/i, label: 'Menu display requested', deliverableText: 'Digital menu section/page' },
  ];

  for (const det of deliverableDetectors) {
    const quote = extractRegexQuote(sentences, det.regex);
    if (quote) {
      pushConfirmed('deliverable', det.label, quote);
      pushDeliverable(det.deliverableText, 'confirmed', quote);
    }
  }

  // 4. Detect explicit page count if stated (e.g. "5-page", "4 pages", "three screens")
  const pageCountRegex = /\b(?:\d+|two|three|four|five|six|seven|eight|ten)[-\s]+(?:pages?|screens?|sections?|views?)\b/i;
  const pageCountQuote = extractRegexQuote(sentences, pageCountRegex);
  if (pageCountQuote) {
    const exactCount = pageCountQuote.match(pageCountRegex)?.[0] ?? pageCountQuote;
    pushConfirmed('deliverable', `Explicit count mentioned: ${exactCount}`, exactCount);
  }

  // 5. Detect explicit features
  const featureDetectors: Array<{ regex: RegExp; label: string; deliverableText?: string }> = [
    { regex: /\bcontact\s+form\b|\benquiry\s+form\b|\binquiry\s+form\b|\blead\s+form\b/i, label: 'Contact / inquiry form', deliverableText: 'Contact / inquiry form with validation' },
    { regex: /\bbooking\b|\bappointment\b|\breservation\b|\bschedule\b/i, label: 'Booking / appointment scheduling', deliverableText: 'Appointment or booking flow' },
    { regex: /\bpayment\b|\brazorpay\b|\bstripe\b|\bupi\b|\bcheckout\b|\bpay\s+online\b/i, label: 'Online payment / checkout integration', deliverableText: 'Payment gateway / checkout integration' },
    { regex: /\bwhatsapp\b/i, label: 'WhatsApp link or button integration', deliverableText: 'WhatsApp contact integration' },
    { regex: /\bmobile[\s-]responsive\b|\bresponsive\b|\bmobile\s+friendly\b|\bphone\s+friendly\b|\bon\s+mobile\b/i, label: 'Mobile-responsive design', deliverableText: 'Mobile-responsive layout across breakpoints' },
    { regex: /\blogin\b|\bsign[\s-]?up\b|\baccount\b|\bauthentication\b/i, label: 'User login / accounts', deliverableText: 'User authentication flow' },
    { regex: /\bsearch\b|\bfilter(?:ing)?\b/i, label: 'Search or filtering capability', deliverableText: 'Search and filter controls' },
    { regex: /\bblog\b|\barticles?\b|\bnews\s+section\b/i, label: 'Blog or articles section', deliverableText: 'Blog / articles section' },
    { regex: /\bgallery\b|\bportfolio\b|\bphotos?\b|\bshowcase\b/i, label: 'Image gallery / showcase', deliverableText: 'Photo gallery / showcase section' },
    { regex: /\bmap\b|\blocation\b|\bdirections\b|\bgoogle\s+maps?\b/i, label: 'Location map / directions', deliverableText: 'Map & directions section' },
    { regex: /\breviews?\b|\btestimonials?\b/i, label: 'Customer reviews / testimonials', deliverableText: 'Testimonials / reviews block' },
    { regex: /\bseo\b|\bgoogle\s+search\b|\brank(?:ing)?\b/i, label: 'Search engine optimization (SEO)', deliverableText: 'On-page SEO metadata and structure' },
    { regex: /\bemail\s+notification\b|\bemail\s+alert\b|\bsms\b|\breminders?\b/i, label: 'Automated reminders / notifications', deliverableText: 'Notification / reminder triggers' },
    { regex: /\banalytics\b|\btracking\b|\bgoogle\s+analytics\b/i, label: 'Analytics tracking', deliverableText: 'Analytics integration' },
    { regex: /\bhindi\b|\benglish\b|\bmultilingual\b|\btwo\s+languages\b|\bhinglish\b/i, label: 'Language requirement mentioned', deliverableText: 'Requested language copy support' },
    { regex: /\bdark\s+mode\b/i, label: 'Dark mode support', deliverableText: 'Light and dark theme support' },
    { regex: /\bcms\b|\badmin\b|\bself[\s-]edit\b|\bupdate\s+(?:it\s+)?myself\b|\bmanage\s+content\b/i, label: 'Content editing / admin management', deliverableText: 'Content management workflow' },
    { regex: /\bwaitlist\b|\bnewsletter\b|\bemail\s+capture\b/i, label: 'Waitlist / email signup capture', deliverableText: 'Waitlist / email capture form' },
  ];

  for (const det of featureDetectors) {
    const quote = extractRegexQuote(sentences, det.regex);
    if (quote) {
      pushConfirmed('feature', det.label, quote);
      if (det.deliverableText) {
        pushDeliverable(det.deliverableText, 'confirmed', quote);
      }
    }
  }

  // 6. Detect explicit constraints (platform, existing assets, tech stack, "no X")
  const constraintDetectors: Array<{ regex: RegExp; label: string }> = [
    { regex: /\bno\s+(?:wordpress|shopify|login|payments?|backend|database|animation|bloat)[^.,;\n]*/i, label: 'Explicit exclusion / constraint' },
    { regex: /\b(?:using|built\s+(?:with|in)|on)\s+(?:wordpress|shopify|webflow|react|next\.?js|html|flutter|wix|squarespace|figma)[^.,;\n]*/i, label: 'Platform / tech preference stated' },
    { regex: /\bexisting\s+(?:logo|website|domain|branding|brand\s+colors|photos|content)[^.,;\n]*/i, label: 'Existing client assets mentioned' },
    { regex: /\bwe\s+(?:already\s+)?have\s+(?:a\s+)?(?:logo|domain|hosting|photos|content|copy|branding|website)[^.,;\n]*/i, label: 'Client-supplied asset stated' },
  ];

  for (const det of constraintDetectors) {
    const matchText = sentences.map((s) => s.match(det.regex)?.[0]).find(Boolean);
    if (matchText) {
      pushConfirmed('constraint', `${det.label}: ${matchText.trim()}`, matchText.trim());
    }
  }

  // 7. Detect explicit goal sentence
  const goalRegex = /\b(?:goal\s+is|to\s+get\s+more|so\s+(?:customers|clients|patients|users|people)\s+can|want\s+to\s+(?:increase|grow|sell|collect|launch|accept|show|build|attract)|purpose\s+is|help\s+(?:us|customers|users|patients)|taaki|taki)\b[^.\n]*/i;
  let extractedGoal = 'To be confirmed';
  for (const sentence of sentences) {
    const m = sentence.match(goalRegex);
    if (m) {
      extractedGoal = sentence.trim();
      pushConfirmed('goal', `Goal mentioned: ${sentence.trim()}`, sentence.trim());
      break;
    }
  }
  if (extractedGoal === 'To be confirmed' && sentences.length > 0) {
    const firstShort = sentences[0].trim();
    if (/\b(?:need|want|looking\s+for|build|create|make|design|chahiye)\b/i.test(firstShort)) {
      unclear.push({
        category: 'goal',
        text: 'Business goal or success metric is implied but not explicitly measured.',
        sourceQuote: firstShort.slice(0, 200),
        note: 'Clarify what outcome defines success (more inquiries, online sales, faster bookings, etc.).',
      });
    }
  }

  // 8. Detect target audience if explicitly mentioned
  const audienceRegex = /\bfor\s+(?:local\s+customers|small\s+businesses|students|patients|parents|freelancers|startups|customers\s+in\s+[a-z\s]+|clients|our\s+members|shoppers|tourists|families|clinics|cafes|restaurants)\b/i;
  let extractedAudience = 'To be confirmed';
  for (const sentence of sentences) {
    const m = sentence.match(audienceRegex);
    if (m) {
      extractedAudience = m[0].replace(/^for\s+/i, '').trim();
      break;
    }
  }

  // 9. Detect vague terms and attach exact quotes
  const seenVague = new Set<string>();
  for (const pattern of VAGUE_PATTERNS) {
    pattern.regex.lastIndex = 0;
    const match = pattern.regex.exec(originalText);
    if (match && !seenVague.has(pattern.label)) {
      seenVague.add(pattern.label);
      const matchedPhrase = match[0].trim();
      vagueTerms.push({
        term: matchedPhrase,
        sourceQuote: matchedPhrase,
        reason: pattern.reason,
        suggestedQuestion: pattern.question,
      });
      unclear.push({
        category: 'constraint',
        text: `Vague wording flagged: "${matchedPhrase}" — ${pattern.reason}`,
        sourceQuote: matchedPhrase,
        note: pattern.question,
      });
    }
  }

  // 10. Check for explicitly ambiguous feature sentences (e.g. "maybe", "probably", "if possible", "not sure")
  const hedgeRegex = /\b(?:maybe|probably|possibly|if\s+possible|if\s+budget\s+allows|not\s+sure|might\s+need|later\s+on|thinking\s+about|perhaps|shayad)\b/i;
  for (const sentence of sentences) {
    if (hedgeRegex.test(sentence)) {
      unclear.push({
        category: 'feature',
        text: 'Tentative / optional requirement needs a yes-or-no decision before quoting.',
        sourceQuote: sentence.slice(0, 220),
        note: 'Confirm whether this belongs in Phase 1 (current quote) or a future phase.',
      });
    }
  }

  // 11. Identify MISSING information (never invent facts!)
  const missingChecks: Array<{ condition: boolean; category: string; text: string; note: string; question?: string; priority: 'must_answer' | 'clarify_later'; qCategory: string; why: string }> = [
    {
      condition: extractedDeadline === 'To be confirmed',
      category: 'deadline',
      text: 'Target launch date / deadline — To be confirmed',
      note: 'No calendar deadline was stated in the request.',
      question: 'What is your target launch date, and is there a fixed event or deadline driving it?',
      priority: 'must_answer',
      qCategory: 'Deadline',
      why: 'Determines schedule feasibility, milestones, and whether scope needs to be phased.',
    },
    {
      condition: extractedBudget === 'To be confirmed',
      category: 'budget',
      text: 'Project budget range — To be confirmed',
      note: 'No budget figure or range was mentioned in the request.',
      question: 'What budget range do you have in mind for this project?',
      priority: 'must_answer',
      qCategory: 'Budget',
      why: 'Helps align features and platform choices with what you want to spend.',
    },
    {
      condition: !pageCountQuote && /\bwebsite|site|app|store|redesign|portal\b/i.test(lower),
      category: 'deliverable',
      text: 'Exact page / screen count and list — To be confirmed',
      note: 'Total number of pages or screens was not specified.',
      question: 'Exactly which pages or screens should be included (for example: Home, About, Services, Menu, Contact)?',
      priority: 'must_answer',
      qCategory: 'Scope',
      why: 'Page and screen count is the single biggest driver of build time and quote accuracy.',
    },
    {
      condition: !/\b(?:already\s+have|we\s+will\s+provide|i\s+have|i'll\s+send|client\s+will\s+provide).{0,35}(?:content|copy|text|photos|images|logo)\b/i.test(lower),
      category: 'content',
      text: 'Content & asset ownership (copywriting, photos, logo) — To be confirmed',
      note: 'Unclear who supplies final text, product photos, and brand logo.',
      question: 'Will you provide the final text, photos, and logo, or should copywriting and stock/custom visuals be included in our quote?',
      priority: 'must_answer',
      qCategory: 'Content',
      why: 'Missing content is the #1 cause of launch delays and unquoted extra work.',
    },
    {
      condition: !/\b(?:domain|hosting|vercel|netlify|hostinger|godaddy|aws|cloudflare|server)\b/i.test(lower),
      category: 'constraint',
      text: 'Domain name, hosting & deployment ownership — To be confirmed',
      note: 'No domain, hosting provider, or maintenance plan was mentioned.',
      question: 'Do you already own a domain name and hosting account, and who will handle updates after launch?',
      priority: 'clarify_later',
      qCategory: 'Tech & Hosting',
      why: 'Clarifies ongoing costs and account access needed before launch.',
    },
    {
      condition: !/\brevision(?:s)?|feedback\s+round|approval\b/i.test(lower),
      category: 'constraint',
      text: 'Approval workflow & revision limit — To be confirmed',
      note: 'No decision-maker or feedback timeline was named.',
      question: 'Who will give final approval on designs, and are 2 rounds of revisions acceptable?',
      priority: 'clarify_later',
      qCategory: 'Process',
      why: 'Prevents endless feedback loops and keeps the project on schedule.',
    },
    {
      condition: extractedAudience === 'To be confirmed',
      category: 'goal',
      text: 'Target audience definition — To be confirmed',
      note: 'No specific user persona or customer group was described.',
      question: 'Who are the main visitors or users you want this project to serve?',
      priority: 'clarify_later',
      qCategory: 'Audience',
      why: 'Guides tone, mobile vs. desktop priority, and accessibility choices.',
    },
    {
      condition: /\bpayment|checkout|store|e-?commerce\b/i.test(lower) && !/\b(?:stripe|razorpay|upi|paypal|cashfree|cod|cash\s+on\s+delivery)\b/i.test(lower),
      category: 'feature',
      text: 'Payment gateway / checkout method — To be confirmed',
      note: 'Online selling/payments mentioned without specifying the provider or rules.',
      question: 'Which payment methods should be supported (e.g., Razorpay, UPI, Stripe, Cash on Delivery), and who handles tax/shipping rules?',
      priority: 'must_answer',
      qCategory: 'Payments',
      why: 'Payment integration requirements vary significantly by provider and region.',
    },
  ];

  for (const check of missingChecks) {
    if (check.condition) {
      missing.push({
        category: check.category,
        text: check.text,
        note: check.note,
      });
      if (check.question) {
        questions.push({
          priority: check.priority,
          category: check.qCategory,
          question: check.question,
          whyItMatters: check.why,
        });
      }
    }
  }

  // Add missing deliverable placeholder if user asked for something unclear
  if (deliverables.length === 0) {
    pushDeliverable('Exact deliverable scope — To be confirmed with client', 'missing', null);
  }

  // Add high-value vague-term questions (deduplicated, cap total questions at 8)
  const existingQuestionText = new Set(questions.map((q) => q.question.toLowerCase()));
  for (const v of vagueTerms) {
    if (questions.length >= 8) break;
    if (!existingQuestionText.has(v.suggestedQuestion.toLowerCase())) {
      existingQuestionText.add(v.suggestedQuestion.toLowerCase());
      questions.push({
        priority: /quick|asap|soon|jaldi|budget|affordable|cheap|sasta/i.test(v.term) ? 'must_answer' : 'clarify_later',
        category: `Clarify "${v.term}"`,
        question: v.suggestedQuestion,
        whyItMatters: v.reason,
      });
    }
  }

  const projectTitle = detectProjectTitle(originalText);
  const summaryParts: string[] = [];
  if (confirmed.length > 0) {
    summaryParts.push(`${confirmed.length} explicitly stated requirement${confirmed.length === 1 ? '' : 's'} extracted with verbatim quotes.`);
  } else {
    summaryParts.push('Very few concrete requirements were stated explicitly.');
  }
  if (vagueTerms.length > 0) {
    summaryParts.push(`${vagueTerms.length} vague term${vagueTerms.length === 1 ? '' : 's'} flagged for clarification.`);
  }
  if (missing.length > 0) {
    summaryParts.push(`${missing.length} key decision${missing.length === 1 ? '' : 's'} marked "To be confirmed".`);
  }

  return verifyAndNormalizeAnalysis(
    originalText,
    {
      overview: {
        projectTitle,
        summary: summaryParts.join(' '),
        goal: extractedGoal,
        deadline: extractedDeadline,
        budget: extractedBudget,
        audience: extractedAudience,
      },
      confirmed,
      unclear,
      missing,
      vagueTerms,
      deliverables,
      questions,
    },
    'rule_based',
    'Rule-Based Analyzer',
  );
}
