import type { BriefAnalysis } from '../types/brief.ts';

function formatCategory(cat: string): string {
  return cat.charAt(0).toUpperCase() + cat.slice(1);
}

export function buildBriefMarkdown(analysis: BriefAnalysis): string {
  const lines: string[] = [];

  lines.push(`# ${analysis.overview.projectTitle} — Project Brief (Draft)`);
  lines.push('');
  lines.push(`> Prepared with RVM Solutions · ${analysis.engineLabel} · Review before sending to client`);
  lines.push('');
  lines.push('## Project Overview');
  lines.push(`- **Summary:** ${analysis.overview.summary}`);
  lines.push(`- **Goal:** ${analysis.overview.goal}`);
  lines.push(`- **Deadline:** ${analysis.overview.deadline}`);
  lines.push(`- **Budget:** ${analysis.overview.budget}`);
  lines.push(`- **Target Audience:** ${analysis.overview.audience}`);
  lines.push('');

  lines.push(`## Confirmed Requirements (${analysis.confirmed.length})`);
  if (analysis.confirmed.length === 0) {
    lines.push('- None explicitly confirmed yet — review client message carefully.');
  } else {
    for (const item of analysis.confirmed) {
      const quotePart = item.sourceQuote ? ` _(Source: "${item.sourceQuote}")_` : '';
      lines.push(`- [${formatCategory(item.category)}] ${item.text}${quotePart}`);
    }
  }
  lines.push('');

  lines.push(`## Unclear Details (${analysis.unclear.length})`);
  if (analysis.unclear.length === 0) {
    lines.push('- No ambiguous items flagged.');
  } else {
    for (const item of analysis.unclear) {
      const quotePart = item.sourceQuote ? ` _(Source: "${item.sourceQuote}")_` : '';
      const notePart = item.note ? ` — ${item.note}` : '';
      lines.push(`- [${formatCategory(item.category)}] ${item.text}${quotePart}${notePart}`);
    }
  }
  lines.push('');

  if (analysis.vagueTerms.length > 0) {
    lines.push(`## Flagged Vague Terms (${analysis.vagueTerms.length})`);
    for (const term of analysis.vagueTerms) {
      lines.push(`- **"${term.sourceQuote}"** — ${term.reason}`);
    }
    lines.push('');
  }

  lines.push(`## Missing Information — To Be Confirmed (${analysis.missing.length})`);
  if (analysis.missing.length === 0) {
    lines.push('- No critical missing decisions detected.');
  } else {
    for (const item of analysis.missing) {
      const notePart = item.note ? ` — ${item.note}` : '';
      lines.push(`- [${formatCategory(item.category)}] ${item.text}${notePart}`);
    }
  }
  lines.push('');

  lines.push(`## Deliverables Checklist (${analysis.deliverables.length})`);
  if (analysis.deliverables.length === 0) {
    lines.push('- [ ] Deliverables to be confirmed with client');
  } else {
    for (const d of analysis.deliverables) {
      const mark = d.checked ? 'x' : ' ';
      const statusLabel = d.status === 'confirmed' ? 'Confirmed' : d.status === 'unclear' ? 'Unclear' : 'Missing';
      lines.push(`- [${mark}] ${d.text} (${statusLabel})`);
    }
  }
  lines.push('');

  const mustAnswer = analysis.questions.filter((q) => q.priority === 'must_answer');
  const clarifyLater = analysis.questions.filter((q) => q.priority === 'clarify_later');

  lines.push('## Client Clarification Questions');
  lines.push('');
  lines.push('### Must Answer Before Starting');
  if (mustAnswer.length === 0) {
    lines.push('- None');
  } else {
    mustAnswer.forEach((q, i) => {
      const status = q.resolved ? '[Resolved]' : '[Open]';
      const ans = q.clientAnswer.trim() ? `\n  - Client answer: ${q.clientAnswer.trim()}` : '';
      lines.push(`${i + 1}. ${status} ${q.question}${ans}`);
    });
  }
  lines.push('');

  lines.push('### Clarify Later');
  if (clarifyLater.length === 0) {
    lines.push('- None');
  } else {
    clarifyLater.forEach((q, i) => {
      const status = q.resolved ? '[Resolved]' : '[Open]';
      const ans = q.clientAnswer.trim() ? `\n  - Client answer: ${q.clientAnswer.trim()}` : '';
      lines.push(`${i + 1}. ${status} ${q.question}${ans}`);
    });
  }
  lines.push('');

  lines.push('---');
  lines.push('Generated locally on demand by RVM Solutions. No client text is stored permanently.');

  return lines.join('\n');
}

export function buildClientQuestionsText(analysis: BriefAnalysis): string {
  const openMust = analysis.questions.filter((q) => q.priority === 'must_answer' && !q.resolved);
  const openLater = analysis.questions.filter((q) => q.priority === 'clarify_later' && !q.resolved);

  const lines: string[] = [];
  lines.push(`Hi! Thanks for sharing the details for "${analysis.overview.projectTitle}". Before I send an accurate quote and timeline, could you confirm a few quick points?`);
  lines.push('');

  if (openMust.length > 0) {
    lines.push('Must confirm before we start:');
    openMust.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.question}`);
    });
    lines.push('');
  }

  if (openLater.length > 0) {
    lines.push('Helpful to clarify next:');
    openLater.forEach((q, idx) => {
      lines.push(`${openMust.length + idx + 1}. ${q.question}`);
    });
    lines.push('');
  }

  if (openMust.length === 0 && openLater.length === 0) {
    return 'All clarification questions have been marked resolved! You are ready to finalize the proposal.';
  }

  lines.push('Once these are confirmed, I will send over the final brief and quote.');
  return lines.join('\n');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to legacy textarea copy
    }
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toSafeSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'project-brief';
}
