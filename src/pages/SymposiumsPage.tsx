import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { SymposiumCard } from '@/components/SymposiumCard';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { fetchColleges, fetchSymposiums } from '@/lib/data';
import type { College, Symposium } from '@/lib/types';

const PER_PAGE = 9;

export function SymposiumsPage() {
  const [params] = useSearchParams();
  const [symposiums, setSymposiums] = useState<Symposium[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [collegeFilter, setCollegeFilter] = useState(params.get('college') ?? '');
  const [page, setPage] = useState(1);

  useEffect(() => {
    Promise.all([fetchSymposiums(), fetchColleges()])
      .then(([syms, cols]) => {
        setSymposiums(syms);
        setColleges(cols);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return symposiums.filter((s) => {
      const matchesQuery =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.venue.toLowerCase().includes(q) ||
        (s.college?.name ?? '').toLowerCase().includes(q);
      const matchesCollege = !collegeFilter || s.college_id === collegeFilter;
      return matchesQuery && matchesCollege;
    });
  }, [symposiums, query, collegeFilter]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const current = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">All Symposiums</h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400">Browse every event published by partner colleges</p>
        </motion.div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search by title, department or venue..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="relative sm:w-64">
            <SlidersHorizontal className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={collegeFilter}
              onChange={(e) => { setCollegeFilter(e.target.value); setPage(1); }}
              className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">All colleges</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : current.length === 0 ? (
            <EmptyState title="No symposiums found" description="Try adjusting your search or filters." />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {current.map((s, i) => <SymposiumCard key={s.id} symposium={s} index={i} />)}
            </div>
          )}
        </div>

        {!loading && totalPages > 1 && (
          <div className="mt-10">
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
