import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Bus, MapPin, Route as RouteIcon, Plus, Building2,
} from 'lucide-react';
import { AdminShell, type NavItem } from '@/components/layout/AdminShell';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { fetchColleges, fetchGovernmentBuses } from '@/lib/data';
import type { College, GovernmentBus } from '@/lib/types';

const navItems: NavItem[] = [
  { to: '/admin/transport', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/transport/buses', label: 'Government Buses', icon: Bus },
  { to: '/admin/transport/profile', label: 'Profile', icon: Building2 },
];

export function TransportDashboardPage() {
  const [buses, setBuses] = useState<GovernmentBus[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchGovernmentBuses(), fetchColleges()])
      .then(([b, c]) => {
        setBuses(b);
        setColleges(c);
      })
      .finally(() => setLoading(false));
  }, []);

  const allStops = new Set<string>();
  buses.forEach((b) => b.stops.forEach((s) => allStops.add(s.toLowerCase())));
  const mappedColleges = new Set(buses.map((b) => b.mapped_college_id).filter(Boolean));

  return (
    <AdminShell navItems={navItems} brandLabel="Transport Admin" roleLabel="Transport Admin">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Government bus route management</p>
          </div>
          <Link to="/admin/transport/buses">
            <Button size="sm"><Plus className="h-4 w-4" /> Add bus</Button>
          </Link>
        </div>
      </motion.div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Government Buses" value={buses.length} icon={Bus} accent="amber" />
            <StatCard label="Total Stops" value={allStops.size} icon={MapPin} accent="emerald" />
            <StatCard label="Active Routes" value={new Set(buses.map((b) => b.route)).size} icon={RouteIcon} accent="sky" />
            <StatCard label="Mapped Colleges" value={mappedColleges.size} icon={Building2} accent="indigo" />
          </>
        )}
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent buses</h2>
          <Link to="/admin/transport/buses" className="text-sm font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400">
            Manage all
          </Link>
        </div>

        <div className="mt-4">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
            </div>
          ) : buses.length === 0 ? (
            <EmptyState
              title="No government buses yet"
              description="Add your first government bus route so students can find it."
              actionLabel="Add bus"
              onAction={() => (window.location.href = '/admin/transport/buses')}
            />
          ) : (
            <div className="space-y-3">
              {buses.slice(0, 5).map((b) => {
                const college = colleges.find((c) => c.id === b.mapped_college_id);
                return (
                  <div key={b.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                        <Bus className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900 dark:text-white">{b.bus_no}</p>
                        <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">{b.route}</p>
                      </div>
                    </div>
                    <Badge variant="warning">{college?.name ?? 'Unmapped'}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
