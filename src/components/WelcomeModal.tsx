import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ClipboardList,
  FileText,
  MessageSquareText,
  ShieldCheck,
  X,
} from 'lucide-react';
import { TechMotionIcon } from './TechMotionIcon.tsx';

export type WelcomeAction = 'paste' | 'sample' | 'builder';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChooseAction: (action: WelcomeAction) => void;
}

const QUICK_PATHS: Array<{
  id: WelcomeAction;
  title: string;
  subtitle: string;
  previewNote: string;
  icon: typeof MessageSquareText;
  activeBg: string;
  activeText: string;
}> = [
  {
    id: 'paste',
    title: '💬 Paste a Client Chat',
    subtitle: 'Drop any WhatsApp, email, or rough note into the live studio deck.',
    previewNote: 'Opens the live analyzer desk and focuses the message box immediately.',
    icon: MessageSquareText,
    activeBg: 'bg-[#361c4d]',
    activeText: 'text-[#f3cf5a]',
  },
  {
    id: 'sample',
    title: '🚀 Run a Live Sample',
    subtitle: 'See a real bakery brief broken down with inline quote verification.',
    previewNote: 'Loads our bakery request and runs full analysis so you see every feature right away.',
    icon: FileText,
    activeBg: 'bg-[#ea6a47]',
    activeText: 'text-white',
  },
  {
    id: 'builder',
    title: '🛠️ Build a Clear Brief',
    subtitle: 'Use our 6-point guided template before sending a proposal.',
    previewNote: 'Opens the guided 6-essential form to compose a crystal-clear client request.',
    icon: ClipboardList,
    activeBg: 'bg-[#f3cf5a]',
    activeText: 'text-[#121014]',
  },
];

export function WelcomeModal({ isOpen, onClose, onChooseAction }: WelcomeModalProps) {
  const [selected, setSelected] = useState<WelcomeAction>('paste');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activePath = QUICK_PATHS.find((p) => p.id === selected) ?? QUICK_PATHS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121014]/75 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={onClose}
    >
      <div
        className="poster-card flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-[#fbf3e7]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dramatic Poster Header */}
        <div className="plum-dots relative border-b-[3px] border-[#121014] px-5 py-6 sm:px-7 sm:py-7 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close welcome popup"
            className="absolute right-4 top-4 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border-2 border-white/35 bg-[#361c4d] text-white transition-colors hover:bg-[#ea6a47] hover:border-[#121014]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-3 pr-10">
            <TechMotionIcon variant="rocket" className="h-12 w-12" />
            <div>
              <div className="inline-flex -rotate-[1deg] items-center rounded-md border-2 border-[#121014] bg-[#f3cf5a] px-3 py-0.5 shadow-[3px_3px_0_#121014]">
                <span className="font-display text-sm font-extrabold tracking-wider uppercase text-[#121014]">
                  RVM Solutions Studio
                </span>
              </div>
              <h2
                id="welcome-modal-title"
                className="font-display mt-2 text-4xl sm:text-5xl font-extrabold leading-[1.02] tracking-tight text-white"
              >
                Welcome to{' '}
                <span className="text-[#ea6a47]">RVM Solutions</span>
              </h2>
            </div>
          </div>
          <p className="mt-2.5 max-w-lg text-sm sm:text-base leading-6 text-[#ebe2f7]">
            Turn messy WhatsApp chats and vague client emails into quote-verified project briefs,
            editable checklists, ready-to-send replies, and formatted PDFs.
          </p>
        </div>

        {/* Interactive Path Picker */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 space-y-4">
          <p className="text-sm font-extrabold text-[#361c4d] uppercase tracking-wider">
            Choose how you want to start
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {QUICK_PATHS.map((item) => {
              const Icon = item.icon;
              const isSelected = selected === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item.id)}
                  onDoubleClick={() => onChooseAction(item.id)}
                  className={`flex flex-col items-start rounded-xl border-2 border-[#121014] p-4 text-left transition-all ${
                    isSelected
                      ? `${item.activeBg} ${item.activeText} -translate-y-0.5 shadow-[4px_4px_0_#121014]`
                      : 'bg-white text-[#121014] hover:bg-[#ebe2f7] shadow-[2px_2px_0_#121014]'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#121014] ${
                      isSelected ? 'bg-white text-[#121014]' : 'bg-[#fbf3e7] text-[#361c4d]'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <span className="font-display mt-3 text-xl font-extrabold leading-tight">
                    {item.title}
                  </span>
                  <span
                    className={`mt-1.5 text-xs sm:text-sm leading-5 ${
                      isSelected && item.id === 'sample'
                        ? 'text-[#fff7f4]'
                        : isSelected && item.id === 'paste'
                          ? 'text-[#ebe2f7]'
                          : 'text-[#3b3344]'
                    }`}
                  >
                    {item.subtitle}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-[#121014] bg-white px-4 py-3 text-sm text-[#121014]">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 text-[#361c4d] shrink-0" aria-hidden="true" />
              <span>
                <strong className="font-bold text-[#361c4d]">Next step:</strong>{' '}
                {activePath.previewNote}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex flex-col-reverse gap-2.5 border-t-2 border-[#121014] bg-[#ebe2f7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg px-4 py-2 text-sm font-bold text-[#361c4d] transition-colors hover:bg-white/70"
          >
            Just browse the site
          </button>

          <button
            type="button"
            onClick={() => onChooseAction(selected)}
            className="poster-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#ea6a47] px-6 py-2.5 text-base font-bold text-white hover:bg-[#cf5230] whitespace-nowrap"
          >
            Enter RVM Solutions
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
