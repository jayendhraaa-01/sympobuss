import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, MapPin, Globe, ArrowRight, Calendar } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { fetchColleges, fetchSymposiums } from '@/lib/data';
import type { College, Symposium } from '@/lib/types';

export function CollegesPage() {
  const [colleges, setColleges] = useState<College[]>([]);
  const [symposiums, setSymposiums] = useState<Symposium[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchColleges(), fetchSymposiums()])
      .then(([cols, syms]) => {
        setColleges(cols);
        setSymposiums(syms);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">Partner Colleges</h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400">Colleges publishing symposiums on SympoBus</p>
        </motion.div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-52 w-full rounded-2xl" />)
            : colleges.length === 0
              ? <EmptyState title="No colleges yet" description="Colleges will appear here once they join SympoBus." />
              : colleges.map((c, i) => {
                  const count = symposiums.filter((s) => s.college_id === c.id).length;
                  return (
                    <motion.div
                      key={c.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: Math.min(i * 0.06, 0.3) }}
                      className="glass-card p-6 transition-transform hover:-translate-y-0.5"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white">
                        <Building2 className="h-6 w-6" />
                      </div>
                      <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">{c.name}</h3>
                      <div className="mt-2 space-y-1.5 text-sm text-slate-500 dark:text-slate-400">
                        {c.location && (
                          <p className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {c.location}</p>
                        )}
                        {c.website && (
                          <p className="flex items-center gap-2">
                            <Globe className="h-4 w-4" />
                            <a href={c.website} target="_blank" rel="noopener noreferrer" className="hover:text-sky-600 dark:hover:text-sky-400">
                              {c.website.replace(/^https?:\/\//, '')}
                            </a>
                          </p>
                        )}
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <Badge variant="info"><Calendar className="mr-1 h-3 w-3" /> {count} symposium{count !== 1 ? 's' : ''}</Badge>
                        <Link
                          to={`/symposiums?college=${c.id}`}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400"
                        >
                          View <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </motion.div>
                  );
                })}
        </div>
      </div>
    </PublicLayout>
  );
}
