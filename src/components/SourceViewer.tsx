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

  const resolved: HighlightRange[] = [];
  for (const r of raw) {
    const overlaps = resolved.some((ex) => r.start < ex.end && r.end > ex.start);
    if (!overlaps) {
      resolved.push(r);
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
      className="poster-card overflow-hidden rounded-xl bg-white lg:sticky lg:top-24"
    >
      <div className="border-b-2 border-[#121014] bg-[#ebe2f7] px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold text-[#361c4d]">
            Original Client Request
          </h2>
          <span className="font-mono text-sm font-bold tabular-nums text-[#361c4d]">
            {analysis.wordCount} words
          </span>
        </div>
        <p className="mt-1 text-sm text-[#2b2530]">
          Tap any highlighted phrase to jump to its matching requirement.
        </p>

        <div
          role="tablist"
          aria-label="Filter inline highlights"
          className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg border-2 border-[#121014] bg-white p-1"
        >
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              role="tab"
              aria-selected={filter === btn.id}
              onClick={() => setFilter(btn.id)}
              className={`min-h-[38px] rounded-md px-3 py-1.5 text-sm font-bold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#361c4d] ${
                filter === btn.id
                  ? 'bg-[#361c4d] text-[#f3cf5a]'
                  : 'text-[#121014] hover:bg-[#fbf3e7]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[60vh] overflow-y-auto px-5 py-5 text-base leading-8 text-[#121014] whitespace-pre-wrap break-words bg-[#fffcf7]">
        {segments.map((seg, idx) => {
          if (!seg.range) {
            return <span key={idx}>{seg.text}</span>;
          }
          const isActive = activeQuoteId === seg.range.itemId;
          const styleClass =
            seg.range.kind === 'confirmed'
              ? isActive
                ? 'bg-emerald-200 text-emerald-950 ring-2 ring-[#121014]'
                : 'bg-emerald-100 text-emerald-950 hover:bg-emerald-200/90'
              : seg.range.kind === 'vague'
                ? isActive
                  ? 'bg-[#f3cf5a] text-[#121014] ring-2 ring-[#121014] underline decoration-[#ea6a47] decoration-wavy underline-offset-4'
                  : 'bg-[#fef3c7] text-[#121014] underline decoration-[#cf5230] decoration-wavy underline-offset-4 hover:bg-[#f3cf5a]/75'
                : isActive
                  ? 'bg-[#f3cf5a] text-[#121014] ring-2 ring-[#121014]'
                  : 'bg-amber-50 text-amber-950 ring-1 ring-amber-500/80 hover:bg-amber-100';

          return (
            <button
              key={idx}
              type="button"
              title={seg.range.label}
              onClick={() => onSelectHighlight(seg.range!.itemId)}
              className={`inline rounded px-1 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#361c4d] ${styleClass}`}
            >
              {seg.text}
            </button>
          );
        })}
      </div>

      <div className="border-t-2 border-[#121014] bg-[#fbf3e7] px-5 py-3 text-sm text-[#121014] flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="inline-flex items-center gap-2 font-semibold">
          <span className="inline-block h-3.5 w-3.5 rounded-xs border border-[#121014] bg-emerald-200" aria-hidden="true" />
          Confirmed quote
        </span>
        <span className="inline-flex items-center gap-2 font-semibold">
          <span className="inline-block h-3.5 w-3.5 rounded-xs border border-[#121014] bg-[#f3cf5a]" aria-hidden="true" />
          Unclear / vague term
        </span>
      </div>
    </aside>
  );
}
