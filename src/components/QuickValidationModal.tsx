import { useEffect } from 'react';
import { ArrowRight, BookOpen, FileText, X } from 'lucide-react';

interface QuickValidationModalProps {
  isOpen: boolean;
  message: string;
  onClose: () => void;
  onLoadSample: () => void;
  onOpenBuilder: () => void;
}

export function QuickValidationModal({
  isOpen,
  message,
  onClose,
  onLoadSample,
  onOpenBuilder,
}: QuickValidationModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="val-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="val-modal-title" className="font-display text-lg font-bold text-slate-950">
              Add a little more context first
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-700">{message}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          <p className="text-sm font-medium text-slate-700">
            Choose the fastest way to get started:
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onLoadSample();
            }}
            className="flex w-full min-h-[56px] items-center justify-between gap-3 rounded-xl border border-teal-300 bg-teal-50/80 px-4 py-3 text-left transition-colors hover:bg-teal-100/80"
          >
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-teal-800 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-base font-semibold text-slate-950">Load a sample request</p>
                <p className="text-sm text-slate-700">Try a realistic bakery, clinic, or Hinglish brief.</p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-teal-800 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBuilder();
            }}
            className="flex w-full min-h-[56px] items-center justify-between gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-left transition-colors hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="h-5 w-5 text-slate-700 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-base font-semibold text-slate-950">Open What-to-Include Guide</p>
                <p className="text-sm text-slate-700">Fill a 6-field template and see examples.</p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-600 shrink-0" aria-hidden="true" />
          </button>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200/70"
          >
            I’ll type it myself
          </button>
        </div>
      </div>
    </div>
  );
}
