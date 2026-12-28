'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Code2,
  Layers,
  BarChart3,
  User,
  Settings,
  Flame,
  X,
} from 'lucide-react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

type NavItem = {
  href:  string;
  label: string;
  icon:  React.JSX.Element;
};

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard',  icon: <LayoutDashboard size={18} /> },
  { href: '/problems',  label: 'Problems',   icon: <Code2 size={18} />           },
  { href: '/platforms', label: 'Platforms',  icon: <Layers size={18} />          },
  { href: '/analytics', label: 'Analytics',  icon: <BarChart3 size={18} />       },
  { href: '/profile',   label: 'Profile',    icon: <User size={18} />            },
  { href: '/settings',  label: 'Settings',   icon: <Settings size={18} />        },
];

type SidebarProps = {
  isOpen?: boolean;
  onClose?: () => void;
};

export function Sidebar({ isOpen = true, onClose }: SidebarProps): React.JSX.Element {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && onClose && (
        <div
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={[
          'fixed top-0 left-0 z-30 h-full',
          'w-60 flex flex-col',
          'bg-[var(--bg-secondary)]',
          'border-r border-[var(--border-default)]',
          'transition-transform duration-300 ease-in-out',
          // Desktop: always visible
          'lg:translate-x-0 lg:static lg:z-auto',
          // Mobile: slide in/out
          isOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-[var(--border-default)] shrink-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 font-semibold text-[var(--text-primary)] hover:opacity-90 transition-opacity"
            onClick={onClose}
          >
            <span className="flex items-center justify-center size-8 rounded-lg bg-brand-500/15 border border-brand-500/30">
              <Flame size={16} className="text-brand-400" />
            </span>
            <span className="text-sm leading-tight">
              DSA Streak<br />
              <span className="text-[10px] font-normal text-[var(--text-muted)] tracking-widest uppercase">Tracker</span>
            </span>
          </Link>

          {/* Mobile close */}
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close navigation"
              className="lg:hidden text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3" aria-label="Main navigation">
          <ul className="space-y-0.5">
            {navItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg',
                      'text-sm font-medium',
                      'transition-all duration-150',
                      isActive
                        ? 'bg-brand-500/10 text-brand-400 border border-brand-500/15'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]',
                    ].join(' ')}
                  >
                    <span className={isActive ? 'text-brand-400' : 'text-[var(--text-muted)]'}>
                      {item.icon}
                    </span>
                    {item.label}
                    {isActive && (
                      <span className="ml-auto size-1.5 rounded-full bg-brand-500" aria-hidden="true" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-[var(--border-default)] shrink-0">
          <ThemeToggle className="w-full justify-start gap-3 px-3 py-2.5 h-auto rounded-lg" />
        </div>
      </aside>
    </>
  );
}
