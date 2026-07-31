import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, ArrowRight, Bus, Building2 } from 'lucide-react';
import type { Symposium } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { formatDate, isUpcoming } from '@/lib/data';

interface SymposiumCardProps {
  symposium: Symposium;
  index?: number;
}

export function SymposiumCard({ symposium, index = 0 }: SymposiumCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.06, 0.4) }}
      className="group glass-card overflow-hidden transition-all hover:shadow-lg hover:shadow-sky-500/5"
    >
      <Link to={`/symposiums/${symposium.id}`} className="block">
        <div className="relative h-44 overflow-hidden">
          {symposium.poster_url ? (
            <img
              src={symposium.poster_url}
              alt={symposium.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sky-100 to-blue-200 dark:from-slate-800 dark:to-slate-700">
              <Calendar className="h-10 w-10 text-sky-400" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <div className="absolute left-3 top-3 flex gap-2">
            {isUpcoming(symposium.date) ? (
              <Badge variant="success" className="bg-white/90 backdrop-blur">Upcoming</Badge>
            ) : (
              <Badge variant="neutral" className="bg-white/90 backdrop-blur">Past</Badge>
            )}
          </div>
          <div className="absolute bottom-3 left-3 right-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-white/90">
              <Building2 className="h-3.5 w-3.5" />
              {symposium.college?.name ?? 'College'}
            </p>
          </div>
        </div>
      </Link>

      <div className="p-5">
        <Link to={`/symposiums/${symposium.id}`}>
          <h3 className="line-clamp-2 text-base font-semibold text-slate-900 transition-colors group-hover:text-sky-600 dark:text-white dark:group-hover:text-sky-400">
            {symposium.title}
          </h3>
        </Link>
        <p className="mt-1 text-xs font-medium text-sky-600 dark:text-sky-400">{symposium.department}</p>

        <div className="mt-3 space-y-1.5 text-sm text-slate-500 dark:text-slate-400">
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0" />
            {formatDate(symposium.date)}
          </p>
          <p className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0" />
            {symposium.time}
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            <span className="truncate">{symposium.venue}</span>
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <Link
            to={`/symposiums/${symposium.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900 transition-colors hover:text-sky-600 dark:text-white dark:hover:text-sky-400"
          >
            View details
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            to={`/search-bus?college=${encodeURIComponent(symposium.college?.name ?? '')}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/20"
          >
            <Bus className="h-3.5 w-3.5" />
            Find bus
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
