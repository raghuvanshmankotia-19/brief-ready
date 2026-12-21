import { FilePlus2, FileText } from 'lucide-react';

interface HeaderProps {
  hasResults: boolean;
  onPrimaryAction: () => void;
}

const NAV_LINKS = [
  { href: '#top', label: 'Home' },
  { href: '#analyzer', label: 'Analyze' },
  { href: '#samples', label: 'Samples' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#security', label: 'Security' },
];

export function Header({ hasResults, onPrimaryAction }: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="#top"
          className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
        >
          Brief<span className="text-teal-700">Ready</span>
        </a>

        {/* Zone 2: Direct navigation links (desktop inline) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-[15px] font-semibold text-slate-700"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-teal-800 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Large, clear primary action button (no star/AI icon) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm sm:text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
          >
            {hasResults ? (
              <>
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                New Request
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" aria-hidden="true" />
                Load Example
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compact single-row mobile navigation links directly inside sticky header */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-slate-100 bg-slate-50/90 px-3 py-1.5 overflow-x-auto"
      >
        <div className="flex items-center gap-4 min-w-max text-sm font-semibold text-slate-700">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 px-1.5 py-1 transition-colors hover:text-teal-800"
            >
              {link.label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
}
