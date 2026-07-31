import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Calendar, Clock, MapPin, Building2, User, Phone, ExternalLink, Bus, BookOpen,
} from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { BusList } from '@/components/BusList';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  fetchCollegeBuses, fetchGovernmentBuses, fetchSymposium, formatDate, isUpcoming,
} from '@/lib/data';
import type { CollegeBus, GovernmentBus, Symposium } from '@/lib/types';

export function SymposiumDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [symposium, setSymposium] = useState<Symposium | null>(null);
  const [collegeBuses, setCollegeBuses] = useState<CollegeBus[]>([]);
  const [govBuses, setGovBuses] = useState<GovernmentBus[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchSymposium(id)
      .then(async (sym) => {
        if (!sym) { setNotFound(true); return; }
        setSymposium(sym);
        const [cb, gb] = await Promise.all([
          fetchCollegeBuses(sym.college_id),
          fetchGovernmentBuses(sym.college_id),
        ]);
        setCollegeBuses(cb);
        setGovBuses(gb);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (notFound) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Symposium not found</h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400">This event may have been removed.</p>
          <Link to="/symposiums" className="mt-6 inline-block">
            <Button variant="outline"><ArrowLeft className="h-4 w-4" /> Back to symposiums</Button>
          </Link>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      {loading ? (
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="mt-4 h-72 w-full rounded-2xl" />
          <Skeleton className="mt-6 h-8 w-2/3" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-full" />
        </div>
      ) : symposium ? (
        <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
          <Link to="/symposiums" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400">
            <ArrowLeft className="h-4 w-4" /> All symposiums
          </Link>

          {/* Poster */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-4 overflow-hidden rounded-2xl"
          >
            {symposium.poster_url ? (
              <img src={symposium.poster_url} alt={symposium.title} className="h-72 w-full object-cover sm:h-96" />
            ) : (
              <div className="flex h-72 items-center justify-center bg-gradient-to-br from-sky-100 to-blue-200 dark:from-slate-800 dark:to-slate-700 sm:h-96">
                <Calendar className="h-12 w-12 text-sky-400" />
              </div>
            )}
          </motion.div>

          {/* Header */}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {isUpcoming(symposium.date) ? (
              <Badge variant="success">Upcoming</Badge>
            ) : (
              <Badge variant="neutral">Past event</Badge>
            )}
            <Badge variant="info">{symposium.department}</Badge>
          </div>

          <h1 className="mt-3 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">{symposium.title}</h1>

          {/* Info grid */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InfoRow icon={Building2} label="College" value={symposium.college?.name ?? '—'} />
            <InfoRow icon={Calendar} label="Date" value={formatDate(symposium.date)} />
            <InfoRow icon={Clock} label="Time" value={symposium.time} />
            <InfoRow icon={MapPin} label="Venue" value={symposium.venue} />
            <InfoRow icon={User} label="Coordinator" value={symposium.coordinator_name} />
            <InfoRow icon={Phone} label="Contact" value={symposium.coordinator_phone} />
          </div>

          {/* Description */}
          {symposium.description && (
            <div className="mt-8">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
                <BookOpen className="h-5 w-5 text-sky-500" /> About this event
              </h2>
              <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-300">{symposium.description}</p>
            </div>
          )}

          {/* Registration */}
          <div className="mt-8 flex flex-wrap gap-3 rounded-2xl bg-sky-50 p-5 dark:bg-sky-500/10">
            <div className="flex-1">
              <p className="text-sm font-semibold text-sky-900 dark:text-sky-200">Ready to participate?</p>
              <p className="text-sm text-sky-700/80 dark:text-sky-300/70">Register through the official link provided by the college.</p>
            </div>
            <a href={symposium.registration_link} target="_blank" rel="noopener noreferrer">
              <Button>
                Register now <ExternalLink className="h-4 w-4" />
              </Button>
            </a>
          </div>

          {/* Buses */}
          <div className="mt-10">
            <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
              <Bus className="h-5 w-5 text-sky-500" /> Available buses
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              College-operated and government buses heading to {symposium.college?.name ?? 'this venue'}
            </p>
            <div className="mt-5">
              <BusList
                collegeBuses={collegeBuses}
                governmentBuses={govBuses}
                emptyText="No bus routes have been added for this symposium yet."
              />
            </div>
          </div>
        </div>
      ) : null}
    </PublicLayout>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Calendar; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{value}</p>
      </div>
    </div>
  );
}
