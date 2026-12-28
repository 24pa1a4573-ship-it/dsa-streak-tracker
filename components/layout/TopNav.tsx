'use client';

import { Menu, Bell, Search } from 'lucide-react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

type TopNavProps = {
  onMenuOpen: () => void;
  pageTitle?: string;
};

export function TopNav({ onMenuOpen, pageTitle }: TopNavProps): React.JSX.Element {
  return (
    <header className="sticky top-0 z-10 h-16 flex items-center gap-3 px-4 sm:px-6 bg-[var(--bg-primary)]/80 backdrop-blur-sm border-b border-[var(--border-default)]">
      {/* Mobile menu trigger */}
      <button
        onClick={onMenuOpen}
        aria-label="Open navigation menu"
        className="lg:hidden flex items-center justify-center size-9 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
      >
        <Menu size={20} />
      </button>

      {/* Page title */}
      {pageTitle && (
        <h1 className="text-sm font-semibold text-[var(--text-primary)] hidden sm:block">
          {pageTitle}
        </h1>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Right actions */}
      <div className="flex items-center gap-1">
        <button
          aria-label="Search"
          className="flex items-center justify-center size-9 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
        >
          <Search size={18} />
        </button>

        <button
          aria-label="Notifications"
          className="flex items-center justify-center size-9 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors relative"
        >
          <Bell size={18} />
          {/* Notification dot */}
          <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-brand-500" aria-hidden="true" />
        </button>

        {/* Theme toggle — hidden on desktop (shown in sidebar) */}
        <ThemeToggle className="lg:hidden" />

        {/* Avatar placeholder */}
        <div
          className="size-8 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center ml-1 cursor-pointer select-none"
          aria-label="User menu"
          role="button"
          tabIndex={0}
        >
          <span className="text-xs font-semibold text-brand-400">K</span>
        </div>
      </div>
    </header>
  );
}
