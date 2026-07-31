import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Bus, Route as RouteIcon, MapPin, Clock, Building2 } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { fetchCollegeBuses, fetchGovernmentBuses, searchBuses } from '@/lib/data';
import type { BusSearchResult, CollegeBus, GovernmentBus } from '@/lib/types';

export function SearchBusPage() {
  const [params, setParams] = useSearchParams();
  const [collegeBuses, setCollegeBuses] = useState<CollegeBus[]>([]);
  const [govBuses, setGovBuses] = useState<GovernmentBus[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  const query = params.get('q') ?? '';
  const [input, setInput] = useState(query);

  useEffect(() => {
    setInput(query);
  }, [query]);

  useEffect(() => {
    Promise.all([fetchCollegeBuses(), fetchGovernmentBuses()])
      .then(([cb, gb]) => {
        setCollegeBuses(cb);
        setGovBuses(gb);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (query) setSubmitted(true);
  }, [query]);

  const results: BusSearchResult[] = useMemo(
    () => searchBuses(collegeBuses, govBuses, query),
    [collegeBuses, govBuses, query],
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setParams(input.trim() ? { q: input } : {});
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">Search Buses</h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400">
            Find college and government buses by bus number, college, route or stop
          </p>
        </motion.div>

        <form onSubmit={handleSearch} className="mt-8 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. PSG-01, TN-23 4521, Gandhipuram, Avinashi Road..."
              className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-700 focus-ring"
          >
            Search
          </button>
        </form>

        <div className="mt-6">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
            </div>
          ) : submitted && query ? (
            results.length === 0 ? (
              <EmptyState
                title="No buses matched your search"
                description="Try a different bus number, college name, route or stop."
              />
            ) : (
              <>
                <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
                  {results.length} result{results.length !== 1 ? 's' : ''} for "<span className="font-semibold text-slate-700 dark:text-slate-200">{query}</span>"
                </p>
                <div className="space-y-3">
                  {results.map((r, i) => (
                    <motion.div
                      key={`${r.type}-${r.id}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: Math.min(i * 0.04, 0.3) }}
                      className="glass-card p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                            r.type === 'College Bus'
                              ? 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400'
                              : 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400'
                          }`}>
                            <Bus className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-lg font-bold text-slate-900 dark:text-white">{r.bus_no}</p>
                            <Badge variant={r.type === 'College Bus' ? 'info' : 'warning'}>{r.type}</Badge>
                          </div>
                        </div>
                        {r.destination && (
                          <div className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                            <Building2 className="h-4 w-4" />
                            {r.destination}
                          </div>
                        )}
                      </div>
                      <div className="mt-4 grid grid-cols-1 gap-2 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
                        <p className="flex items-start gap-2"><RouteIcon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /> {r.route}</p>
                        <p className="flex items-center gap-2"><Clock className="h-4 w-4 shrink-0 text-slate-400" /> {r.timing}</p>
                        <p className="flex items-start gap-2 sm:col-span-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /> {r.stops.join(' → ')}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </>
            )
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-16 text-center dark:border-slate-700">
              <Search className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                Enter a bus number, college name, route or stop to find matching buses.
              </p>
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
