import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarDays, Bus, CalendarClock, ArrowUpRight, Plus, Building2,
} from 'lucide-react';
import { AdminShell, type NavItem } from '@/components/layout/AdminShell';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/lib/auth';
import { fetchCollegeBuses, fetchColleges, fetchSymposiums, formatDate, isUpcoming } from '@/lib/data';
import type { College, CollegeBus, Symposium } from '@/lib/types';

const navItems: NavItem[] = [
  { to: '/admin/college', label: 'Dashboard', icon: CalendarDays, end: true },
  { to: '/admin/college/symposiums', label: 'Manage Symposiums', icon: CalendarClock },
  { to: '/admin/college/buses', label: 'Manage College Buses', icon: Bus },
  { to: '/admin/college/profile', label: 'Profile', icon: Building2 },
];

export function CollegeDashboardPage() {
  const { profile } = useAuth();
  const [symposiums, setSymposiums] = useState<Symposium[]>([]);
  const [buses, setBuses] = useState<CollegeBus[]>([]);
  const [college, setCollege] = useState<College | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.college_id) { setLoading(false); return; }
    Promise.all([
      fetchSymposiums(),
      fetchCollegeBuses(profile.college_id),
      fetchColleges(),
    ]).then(([syms, buses, cols]) => {
      setSymposiums(syms.filter((s) => s.college_id === profile.college_id));
      setBuses(buses);
      setCollege(cols.find((c) => c.id === profile.college_id) ?? null);
    }).finally(() => setLoading(false));
  }, [profile?.college_id]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todays = symposiums.filter((s) => new Date(s.date).toDateString() === today.toDateString());
  const upcoming = symposiums.filter((s) => isUpcoming(s.date));

  return (
    <AdminShell navItems={navItems} brandLabel="College Admin" roleLabel="College Admin">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {college ? `${college.name} — ${college.location ?? ''}` : 'Welcome back'}
            </p>
          </div>
          <Link to="/admin/college/symposiums">
            <Button size="sm"><Plus className="h-4 w-4" /> New symposium</Button>
          </Link>
        </div>
      </motion.div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Total Symposiums" value={symposiums.length} icon={CalendarDays} accent="sky" />
            <StatCard label="Today's Events" value={todays.length} icon={CalendarClock} accent="amber" />
            <StatCard label="College Buses" value={buses.length} icon={Bus} accent="emerald" />
            <StatCard label="Upcoming Events" value={upcoming.length} icon={ArrowUpRight} accent="indigo" />
          </>
        )}
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Your symposiums</h2>
          <Link to="/admin/college/symposiums" className="text-sm font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400">
            Manage all
          </Link>
        </div>

        <div className="mt-4">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
            </div>
          ) : symposiums.length === 0 ? (
            <EmptyState
              title="No symposiums yet"
              description="Create your first symposium to publish it on SympoBus."
              actionLabel="Create symposium"
              onAction={() => (window.location.href = '/admin/college/symposiums')}
            />
          ) : (
            <div className="space-y-3">
              {symposiums.slice(0, 5).map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">{s.title}</p>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      {s.department} · {formatDate(s.date)} · {s.time}
                    </p>
                  </div>
                  {isUpcoming(s.date) ? <Badge variant="success">Upcoming</Badge> : <Badge variant="neutral">Past</Badge>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
