import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bus, Menu, Moon, Sun, X, LogOut, ChevronRight,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTheme } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import { toastStore } from '@/lib/toast';
import { Badge } from '@/components/ui/Badge';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

interface AdminShellProps {
  children: ReactNode;
  navItems: NavItem[];
  brandLabel: string;
  roleLabel: string;
}

const roleBadge = {
  super_admin: { variant: 'info' as const, text: 'Super Admin' },
  college_admin: { variant: 'success' as const, text: 'College Admin' },
  transport_admin: { variant: 'warning' as const, text: 'Transport Admin' },
};

export function AdminShell({ children, navItems, brandLabel, roleLabel }: AdminShellProps) {
  const { theme, toggleTheme } = useTheme();
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    toastStore.success('Signed out successfully');
    navigate('/');
  };

  const badge = profile ? roleBadge[profile.role] : null;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950">
      {/* Sidebar - desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <SidebarContent
          navItems={navItems}
          brandLabel={brandLabel}
          roleLabel={roleLabel}
          profileName={profile?.name ?? ''}
          profileEmail={profile?.email ?? ''}
          badge={badge}
          onSignOut={handleSignOut}
        />
      </aside>

      {/* Sidebar - mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col border-r border-slate-200 bg-white animate-fade-in dark:border-slate-800 dark:bg-slate-900">
            <SidebarContent
              navItems={navItems}
              brandLabel={brandLabel}
              roleLabel={roleLabel}
              profileName={profile?.name ?? ''}
              profileEmail={profile?.email ?? ''}
              badge={badge}
              onSignOut={handleSignOut}
              onNavigate={() => setOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 px-4 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/80 sm:px-6">
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 focus-ring lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" className="hidden items-center gap-1.5 text-sm text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400 lg:flex">
            <span>View public site</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white focus-ring"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </button>
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-100 py-1.5 pl-1.5 pr-3 dark:bg-slate-800">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-bold text-white">
                {(profile?.name ?? 'A').charAt(0).toUpperCase()}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold leading-tight text-slate-900 dark:text-white">{profile?.name}</p>
                <p className="text-[10px] leading-tight text-slate-400">{roleLabel}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

interface SidebarContentProps {
  navItems: NavItem[];
  brandLabel: string;
  roleLabel: string;
  profileName: string;
  profileEmail: string;
  badge: { variant: 'info' | 'success' | 'warning'; text: string } | null;
  onSignOut: () => void;
  onNavigate?: () => void;
}

function SidebarContent({
  navItems, brandLabel, profileName, profileEmail, badge, onSignOut, onNavigate,
}: SidebarContentProps) {
  return (
    <>
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
        <Link to="/admin" className="flex items-center gap-2.5" onClick={onNavigate}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white">
            <Bus className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold text-slate-900 dark:text-white">
              Sympo<span className="text-sky-600 dark:text-sky-400">Bus</span>
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
              {brandLabel}
            </span>
          </div>
        </Link>
        {onNavigate && (
          <button onClick={onNavigate} className="text-slate-400 lg:hidden" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
          <div className="flex items-center justify-between">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{profileName}</p>
            {badge && <Badge variant={badge.variant}>{badge.text}</Badge>}
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-400">{profileEmail}</p>
        </div>
        <button
          onClick={onSignOut}
          className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-red-500/10 dark:hover:text-red-400 focus-ring"
        >
          <LogOut className="h-5 w-5" />
          Sign out
        </button>
      </div>
    </>
  );
}
