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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121014]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="val-modal-title"
      onClick={onClose}
    >
      <div
        className="poster-card w-full max-w-md overflow-hidden rounded-xl bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="plum-dots flex items-start justify-between gap-3 border-b-[3px] border-[#121014] px-5 py-4 text-white">
          <div>
            <h2 id="val-modal-title" className="font-display text-2xl font-extrabold text-[#f3cf5a]">
              Add a little more context first
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#ebe2f7]">{message}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border-2 border-white/30 text-white hover:bg-[#ea6a47] hover:border-[#121014]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 bg-[#fffcf7] p-5">
          <p className="text-sm font-bold text-[#121014]">
            Choose the fastest way to get started:
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onLoadSample();
            }}
            className="poster-btn flex w-full min-h-[56px] items-center justify-between gap-3 rounded-lg bg-[#f3cf5a] px-4 py-3 text-left hover:bg-[#e5be41]"
          >
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-[#361c4d] shrink-0" aria-hidden="true" />
              <div>
                <p className="text-base font-bold text-[#121014]">Load a sample request</p>
                <p className="text-sm text-[#2b2530]">Try a realistic bakery, clinic, or Hinglish brief.</p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-[#121014] shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenBuilder();
            }}
            className="poster-btn flex w-full min-h-[56px] items-center justify-between gap-3 rounded-lg bg-[#ebe2f7] px-4 py-3 text-left hover:bg-[#dfd1f2]"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="h-5 w-5 text-[#361c4d] shrink-0" aria-hidden="true" />
              <div>
                <p className="text-base font-bold text-[#121014]">Open What-to-Include Guide</p>
                <p className="text-sm text-[#2b2530]">Fill a 6-field template and see examples.</p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-[#361c4d] shrink-0" aria-hidden="true" />
          </button>
        </div>

        <div className="border-t-2 border-[#121014] bg-[#fbf3e7] px-5 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-lg px-4 py-2 text-sm font-bold text-[#121014] hover:bg-white"
          >
            I’ll type it myself
          </button>
        </div>
      </div>
    </div>
  );
}
