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
  { href: '#faq', label: 'FAQ' },
  { href: '#security', label: 'Security' },
];

export function Header({ hasResults, onPrimaryAction }: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b-[3px] border-[#121014] bg-[#fbf3e7]/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:gap-8">
        {/* Zone 1: Brand wordmark styled after the poster plum/coral plaque */}
        <a
          href="#top"
          className="font-display inline-flex items-center text-2xl sm:text-[1.85rem] font-extrabold tracking-tight leading-none whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#361c4d]"
        >
          <span className="text-[#361c4d]">Brief</span>
          <span className="text-[#ea6a47]">Ready</span>
        </a>

        {/* Zone 2: Direct navigation links (desktop inline) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-[15px] font-bold text-[#121014]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#ea6a47] hover:underline decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#361c4d]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single crisp primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="poster-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#ea6a47] px-5 py-2 text-sm sm:text-[15px] font-bold text-white hover:bg-[#cf5230] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#121014] whitespace-nowrap shrink-0"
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
        className="md:hidden border-t-2 border-[#121014] bg-[#f3cf5a] px-3 py-1.5 overflow-x-auto"
      >
        <div className="flex items-center gap-4 min-w-max text-sm font-bold text-[#121014]">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 px-1.5 py-0.5 transition-colors hover:text-[#361c4d]"
            >
              {link.label}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
}
