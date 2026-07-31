import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search, ArrowRight, Bus, Shield, Sparkles, Building2, CalendarDays, Route, Users,
} from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { SymposiumCard } from '@/components/SymposiumCard';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { fetchColleges, fetchSymposiums, isUpcoming } from '@/lib/data';
import type { College, Symposium } from '@/lib/types';

export function HomePage() {
  const navigate = useNavigate();
  const [symposiums, setSymposiums] = useState<Symposium[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    Promise.all([fetchSymposiums(), fetchColleges()])
      .then(([syms, cols]) => {
        setSymposiums(syms);
        setColleges(cols);
      })
      .finally(() => setLoading(false));
  }, []);

  const upcoming = symposiums.filter((s) => isUpcoming(s.date)).slice(0, 6);
  const featured = symposiums.slice(0, 3);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/search-bus?q=${encodeURIComponent(query)}`);
  };

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-sky-50 via-white to-blue-50 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900" />
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-sky-400/20 blur-3xl dark:bg-sky-500/10" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl dark:bg-indigo-500/10" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/70 px-4 py-1.5 text-sm font-medium text-sky-700 backdrop-blur dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-300"
            >
              <Sparkles className="h-4 w-4" />
              One platform for symposiums & bus routes
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="mt-6 text-4xl font-bold tracking-tight text-slate-900 text-balance dark:text-white sm:text-5xl lg:text-6xl"
            >
              Discover symposiums.
              <br />
              <span className="bg-gradient-to-r from-sky-600 to-blue-600 bg-clip-text text-transparent dark:from-sky-400 dark:to-blue-400">
                Find your bus route.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-300"
            >
              Browse symposiums from multiple colleges and instantly see which college and
              government buses will get you there — routes, stops, and timings in one place.
            </motion.p>

            {/* Search */}
            <motion.form
              onSubmit={handleSearch}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="mx-auto mt-8 flex max-w-xl items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 p-2 shadow-lg shadow-sky-500/5 backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/80"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by bus number, college, route or stop..."
                  className="w-full rounded-xl border-0 bg-transparent pl-10 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 dark:text-white"
                />
              </div>
              <Button type="submit" size="md" className="shrink-0">
                Search
                <ArrowRight className="h-4 w-4" />
              </Button>
            </motion.form>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-sky-500" /> {symposiums.length} symposiums</span>
              <span className="flex items-center gap-2"><Building2 className="h-4 w-4 text-emerald-500" /> {colleges.length} colleges</span>
              <span className="flex items-center gap-2"><Bus className="h-4 w-4 text-indigo-500" /> Bus routes mapped</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Featured Symposiums</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Hand-picked events you shouldn't miss</p>
          </div>
          <Link to="/symposiums" className="hidden items-center gap-1 text-sm font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 sm:inline-flex">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)
            : featured.map((s, i) => <SymposiumCard key={s.id} symposium={s} index={i} />)}
        </div>
      </section>

      {/* Upcoming */}
      <section className="border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">Upcoming Symposiums</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Plan ahead — these events are coming soon</p>
            </div>
            <Link to="/symposiums" className="hidden items-center gap-1 text-sm font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 sm:inline-flex">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)
              : upcoming.length === 0
                ? <p className="col-span-full text-sm text-slate-500">No upcoming symposiums yet.</p>
                : upcoming.map((s, i) => <SymposiumCard key={s.id} symposium={s} index={i} />)}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">How SympoBus works</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Three simple steps from discovery to arrival</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
          {[
            { icon: Search, title: 'Discover', desc: 'Browse symposiums by college, department, or date — no login needed.' },
            { icon: Route, title: 'Find buses', desc: 'See every college and government bus heading to the venue, with stops and timings.' },
            { icon: Users, title: 'Register & go', desc: 'Jump to the registration link and board the right bus with confidence.' },
          ].map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="glass-card p-6 text-center"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
                <step.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">{step.title}</h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{step.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Admin CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 px-8 py-12 text-center dark:border dark:border-slate-800">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sky-500/20 blur-3xl" />
          <div className="relative">
            <Shield className="mx-auto h-10 w-10 text-sky-400" />
            <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">Are you a college or transport admin?</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300">
              Sign in to manage your symposiums, college buses, or government bus routes.
            </p>
            <Link
              to="/login"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition-transform hover:scale-[1.02]"
            >
              Admin Login <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
