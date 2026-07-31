import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Building2, Users, Bus, CalendarClock, Plus, ArrowRight, ShieldCheck,
} from 'lucide-react';
import { AdminShell, type NavItem } from '@/components/layout/AdminShell';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/lib/auth';
import {
  fetchCollegeBuses, fetchColleges, fetchGovernmentBuses, fetchSymposiums,
} from '@/lib/data';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

const navItems: NavItem[] = [
  { to: '/admin/super', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/super/colleges', label: 'Manage Colleges', icon: Building2 },
  { to: '/admin/super/admins', label: 'Manage Admins', icon: Users },
  { to: '/admin/super/reports', label: 'Reports', icon: CalendarClock },
  { to: '/admin/super/profile', label: 'Profile', icon: ShieldCheck },
];

export function SuperDashboardPage() {
  const [counts, setCounts] = useState({
    colleges: 0, symposiums: 0, collegeBuses: 0, govBuses: 0, admins: 0,
  });
  const [recentAdmins, setRecentAdmins] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchColleges(),
      fetchSymposiums(),
      fetchCollegeBuses(),
      fetchGovernmentBuses(),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(5),
    ]).then(([cols, syms, cb, gb, admins]) => {
      setCounts({
        colleges: cols.length,
        symposiums: syms.length,
        collegeBuses: cb.length,
        govBuses: gb.length,
        admins: (admins.data as Profile[])?.length ?? 0,
      });
      setRecentAdmins((admins.data as Profile[]) ?? []);
    }).finally(() => setLoading(false));
  }, []);

  const totalBuses = counts.collegeBuses + counts.govBuses;

  return (
    <AdminShell navItems={navItems} brandLabel="Super Admin" roleLabel="Super Admin">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Platform-wide overview and controls</p>
          </div>
          <Link to="/admin/super/admins">
            <Button size="sm"><Plus className="h-4 w-4" /> Add admin</Button>
          </Link>
        </div>
      </motion.div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Colleges" value={counts.colleges} icon={Building2} accent="sky" />
            <StatCard label="Symposiums" value={counts.symposiums} icon={CalendarClock} accent="emerald" />
            <StatCard label="Admin Accounts" value={counts.admins} icon={Users} accent="indigo" />
            <StatCard label="College Buses" value={counts.collegeBuses} icon={Bus} accent="amber" />
            <StatCard label="Government Buses" value={counts.govBuses} icon={Bus} accent="rose" />
            <StatCard label="Total Buses" value={totalBuses} icon={Bus} accent="sky" />
          </>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Quick actions</h2>
          <div className="mt-4 space-y-2">
            {[
              { to: '/admin/super/colleges', label: 'Manage colleges', icon: Building2 },
              { to: '/admin/super/admins', label: 'Manage admin accounts', icon: Users },
              { to: '/admin/super/reports', label: 'View reports & analytics', icon: CalendarClock },
            ].map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 transition-colors hover:border-sky-300 hover:bg-sky-50 dark:border-slate-800 dark:hover:border-sky-500/30 dark:hover:bg-sky-500/5"
              >
                <span className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <a.icon className="h-5 w-5 text-sky-500" />
                  {a.label}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent admin accounts</h2>
          <div className="mt-4 space-y-3">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)
            ) : recentAdmins.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No admin accounts yet.</p>
            ) : (
              recentAdmins.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-bold text-white">
                    {a.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{a.name}</p>
                    <p className="truncate text-xs text-slate-400">{a.email}</p>
                  </div>
                  <span className="text-xs font-medium capitalize text-slate-500 dark:text-slate-400">
                    {a.role.replace('_', ' ')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
