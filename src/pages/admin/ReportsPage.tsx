import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Building2, Users, CalendarClock, ShieldCheck, TrendingUp, Bus,
} from 'lucide-react';
import { AdminShell, type NavItem } from '@/components/layout/AdminShell';
import { StatCard } from '@/components/ui/StatCard';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import {
  fetchCollegeBuses, fetchColleges, fetchGovernmentBuses, fetchSymposiums, isUpcoming,
} from '@/lib/data';
import { supabase } from '@/lib/supabase';
import type { College, CollegeBus, GovernmentBus, Profile, Symposium } from '@/lib/types';

const navItems: NavItem[] = [
  { to: '/admin/super', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/super/colleges', label: 'Manage Colleges', icon: Building2 },
  { to: '/admin/super/admins', label: 'Manage Admins', icon: Users },
  { to: '/admin/super/reports', label: 'Reports', icon: CalendarClock },
  { to: '/admin/super/profile', label: 'Profile', icon: ShieldCheck },
];

export function ReportsPage() {
  const [loading, setLoading] = useState(true);
  const [colleges, setColleges] = useState<College[]>([]);
  const [symposiums, setSymposiums] = useState<Symposium[]>([]);
  const [collegeBuses, setCollegeBuses] = useState<CollegeBus[]>([]);
  const [govBuses, setGovBuses] = useState<GovernmentBus[]>([]);
  const [admins, setAdmins] = useState<Profile[]>([]);

  useEffect(() => {
    Promise.all([
      fetchColleges(),
      fetchSymposiums(),
      fetchCollegeBuses(),
      fetchGovernmentBuses(),
      supabase.from('profiles').select('*'),
    ]).then(([c, s, cb, gb, p]) => {
      setColleges(c);
      setSymposiums(s);
      setCollegeBuses(cb);
      setGovBuses(gb);
      setAdmins((p.data as Profile[]) ?? []);
    }).finally(() => setLoading(false));
  }, []);

  const upcoming = symposiums.filter((s) => isUpcoming(s.date));
  const past = symposiums.filter((s) => !isUpcoming(s.date));
  const collegeAdmins = admins.filter((a) => a.role === 'college_admin');
  const transportAdmins = admins.filter((a) => a.role === 'transport_admin');
  const superAdmins = admins.filter((a) => a.role === 'super_admin');

  // Symposiums per college
  const perCollege = colleges.map((c) => ({
    name: c.name,
    symposiums: symposiums.filter((s) => s.college_id === c.id).length,
    buses: collegeBuses.filter((b) => b.college_id === c.id).length,
    govBuses: govBuses.filter((b) => b.mapped_college_id === c.id).length,
  })).sort((a, b) => b.symposiums - a.symposiums);

  const maxSyms = Math.max(...perCollege.map((p) => p.symposiums), 1);

  return (
    <AdminShell navItems={navItems} brandLabel="Super Admin" roleLabel="Super Admin">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Reports & Analytics</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Platform-wide statistics and breakdowns</p>
      </motion.div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Total Symposiums" value={symposiums.length} icon={CalendarClock} accent="sky" hint={`${upcoming.length} upcoming`} />
            <StatCard label="Total Buses" value={collegeBuses.length + govBuses.length} icon={Bus} accent="emerald" hint={`${govBuses.length} government`} />
            <StatCard label="Admin Accounts" value={admins.length} icon={Users} accent="indigo" hint={`${collegeAdmins.length} college`} />
            <StatCard label="Partner Colleges" value={colleges.length} icon={Building2} accent="amber" />
          </>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Symposiums per college chart */}
        <div className="glass-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
            <TrendingUp className="h-5 w-5 text-sky-500" /> Symposiums per college
          </h2>
          <div className="mt-5 space-y-4">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)
            ) : perCollege.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No data yet.</p>
            ) : (
              perCollege.map((p) => (
                <div key={p.name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate text-slate-600 dark:text-slate-300">{p.name}</span>
                    <span className="ml-2 font-semibold text-slate-900 dark:text-white">{p.symposiums}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(p.symposiums / maxSyms) * 100}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-600"
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Admin breakdown */}
        <div className="glass-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
            <Users className="h-5 w-5 text-sky-500" /> Admin breakdown
          </h2>
          <div className="mt-5 space-y-3">
            {[
              { label: 'Super Admins', count: superAdmins.length, variant: 'info' as const },
              { label: 'College Admins', count: collegeAdmins.length, variant: 'success' as const },
              { label: 'Transport Admins', count: transportAdmins.length, variant: 'warning' as const },
            ].map((r) => (
              <div key={r.label} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 dark:border-slate-800">
                <span className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <Badge variant={r.variant}>{r.label}</Badge>
                </span>
                <span className="text-lg font-bold text-slate-900 dark:text-white">{r.count}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Event status</h3>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-500/10">
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">{upcoming.length}</p>
                <p className="text-xs text-emerald-600/80 dark:text-emerald-400/70">Upcoming events</p>
              </div>
              <div className="rounded-xl bg-slate-100 p-4 dark:bg-slate-800">
                <p className="text-2xl font-bold text-slate-700 dark:text-slate-300">{past.length}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Past events</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* College detail table */}
      <div className="mt-8 glass-card overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">College overview</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-400 dark:border-slate-800">
                <th className="px-6 py-3 font-medium">College</th>
                <th className="px-6 py-3 font-medium">Symposiums</th>
                <th className="px-6 py-3 font-medium">College Buses</th>
                <th className="px-6 py-3 font-medium">Gov Buses</th>
                <th className="px-6 py-3 font-medium">Total Buses</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 5 }).map((__, j) => <td key={j} className="px-6 py-4"><Skeleton className="h-5 w-full" /></td>)}
                  </tr>
                ))
              ) : perCollege.map((p) => (
                <tr key={p.name} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">{p.name}</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300">{p.symposiums}</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300">{p.buses}</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-300">{p.govBuses}</td>
                  <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{p.buses + p.govBuses}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
