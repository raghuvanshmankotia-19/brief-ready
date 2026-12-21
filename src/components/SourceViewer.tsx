import { useMemo, useState } from 'react';
import type { BriefAnalysis } from '../types/brief.ts';

type HighlightFilter = 'all' | 'confirmed' | 'unclear' | 'vague';

interface HighlightRange {
  start: number;
  end: number;
  kind: 'confirmed' | 'unclear' | 'vague';
  label: string;
  itemId: string;
}

interface SourceViewerProps {
  analysis: BriefAnalysis;
  activeQuoteId: string | null;
  onSelectHighlight: (itemId: string) => void;
}

function findRanges(
  source: string,
  candidates: Array<{ quote: string; kind: 'confirmed' | 'unclear' | 'vague'; label: string; itemId: string }>,
): HighlightRange[] {
  const lower = source.toLowerCase();
  const raw: HighlightRange[] = [];

  for (const c of candidates) {
    const trimmed = c.quote.trim();
    if (trimmed.length < 2) continue;
    const idx = lower.indexOf(trimmed.toLowerCase());
    if (idx === -1) continue;
    raw.push({
      start: idx,
      end: idx + trimmed.length,
      kind: c.kind,
      label: c.label,
      itemId: c.itemId,
    });
  }

  // Prioritize shorter specific highlights (vague terms > unclear > confirmed) on overlap
  const priorityRank: Record<HighlightRange['kind'], number> = {
    vague: 3,
    unclear: 2,
    confirmed: 1,
  };

  raw.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    const pDiff = priorityRank[b.kind] - priorityRank[a.kind];
    if (pDiff !== 0) return pDiff;
    return a.end - a.start - (b.end - b.start);
  });

  // Resolve overlaps cleanly so every character renders at most once (zero duplicate text)
  const resolved: HighlightRange[] = [];
  for (const r of raw) {
    const overlaps = resolved.some((ex) => r.start < ex.end && r.end > ex.start);
    if (!overlaps) {
      resolved.push(r);
    } else {
      // Allow higher-priority shorter span to split only if strictly preferred; otherwise skip
      continue;
    }
  }
  return resolved.sort((a, b) => a.start - b.start);
}

export function SourceViewer({ analysis, activeQuoteId, onSelectHighlight }: SourceViewerProps) {
  const [filter, setFilter] = useState<HighlightFilter>('all');

  const ranges = useMemo(() => {
    const candidates: Array<{
      quote: string;
      kind: 'confirmed' | 'unclear' | 'vague';
      label: string;
      itemId: string;
    }> = [];

    if (filter === 'all' || filter === 'vague') {
      for (const v of analysis.vagueTerms) {
        candidates.push({
          quote: v.sourceQuote,
          kind: 'vague',
          label: `Vague term: ${v.term}`,
          itemId: v.id,
        });
      }
    }

    if (filter === 'all' || filter === 'unclear') {
      for (const u of analysis.unclear) {
        if (u.sourceQuote && u.quoteVerified) {
          candidates.push({
            quote: u.sourceQuote,
            kind: 'unclear',
            label: `Unclear: ${u.text}`,
            itemId: u.id,
          });
        }
      }
    }

    if (filter === 'all' || filter === 'confirmed') {
      for (const c of analysis.confirmed) {
        if (c.sourceQuote && c.quoteVerified) {
          candidates.push({
            quote: c.sourceQuote,
            kind: 'confirmed',
            label: `Confirmed: ${c.text}`,
            itemId: c.id,
          });
        }
      }
    }

    return findRanges(analysis.originalRequest, candidates);
  }, [analysis, filter]);

  const segments = useMemo(() => {
    const result: Array<{ text: string; range?: HighlightRange }> = [];
    let cursor = 0;
    for (const r of ranges) {
      if (r.start > cursor) {
        result.push({ text: analysis.originalRequest.slice(cursor, r.start) });
      }
      result.push({ text: analysis.originalRequest.slice(r.start, r.end), range: r });
      cursor = r.end;
    }
    if (cursor < analysis.originalRequest.length) {
      result.push({ text: analysis.originalRequest.slice(cursor) });
    }
    return result;
  }, [analysis.originalRequest, ranges]);

  const filterButtons: Array<{ id: HighlightFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'confirmed', label: 'Confirmed' },
    { id: 'unclear', label: 'Unclear' },
    { id: 'vague', label: 'Vague Terms' },
  ];

  return (
    <aside
      aria-label="Original client request with source highlights"
      className="rounded-xl border border-slate-200 bg-white lg:sticky lg:top-20"
    >
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Original Client Request
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {analysis.wordCount} words
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Green marks verified confirmed quotes. Amber marks unclear or vague wording.
        </p>

        <div
          role="tablist"
          aria-label="Filter inline highlights"
          className="mt-3 flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              role="tab"
              aria-selected={filter === btn.id}
              onClick={() => setFilter(btn.id)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 ${
                filter === btn.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[60vh] overflow-y-auto px-5 py-5 text-[15px] leading-7 text-slate-800 whitespace-pre-wrap break-words">
        {segments.map((seg, idx) => {
          if (!seg.range) {
            return <span key={idx}>{seg.text}</span>;
          }
          const isActive = activeQuoteId === seg.range.itemId;
          const styleClass =
            seg.range.kind === 'confirmed'
              ? isActive
                ? 'bg-emerald-200 text-emerald-950 ring-2 ring-emerald-600'
                : 'bg-emerald-100 text-emerald-950 hover:bg-emerald-200/80'
              : seg.range.kind === 'vague'
                ? isActive
                  ? 'bg-amber-300 text-amber-950 ring-2 ring-amber-600 underline decoration-amber-700 decoration-wavy underline-offset-4'
                  : 'bg-amber-100 text-amber-950 underline decoration-amber-600 decoration-wavy underline-offset-4 hover:bg-amber-200/90'
                : isActive
                  ? 'bg-amber-200 text-amber-950 ring-2 ring-amber-600'
                  : 'bg-amber-50 text-amber-950 ring-1 ring-amber-300/70 hover:bg-amber-100';

          return (
            <button
              key={idx}
              type="button"
              title={seg.range.label}
              onClick={() => onSelectHighlight(seg.range!.itemId)}
              className={`inline rounded px-0.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 ${styleClass}`}
            >
              {seg.text}
            </button>
          );
        })}
      </div>

      <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-200 ring-1 ring-emerald-400" aria-hidden="true" />
          Confirmed quote
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-amber-200 ring-1 ring-amber-400" aria-hidden="true" />
          Unclear / vague term
        </span>
      </div>
    </aside>
  );
}
