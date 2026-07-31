import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bus, Clock, MapPin, Route as RouteIcon, Phone, User } from 'lucide-react';
import type { CollegeBus, GovernmentBus } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';

type AnyBus = (CollegeBus | GovernmentBus) & { mapped_college?: { name: string }; college?: { name: string } };

interface BusListProps {
  collegeBuses?: CollegeBus[];
  governmentBuses?: GovernmentBus[];
  emptyText?: string;
}

export function BusList({ collegeBuses = [], governmentBuses = [], emptyText = 'No buses listed.' }: BusListProps) {
  const all: { bus: AnyBus; type: 'College Bus' | 'Government Bus' }[] = [
    ...collegeBuses.map((b) => ({ bus: b as AnyBus, type: 'College Bus' as const })),
    ...governmentBuses.map((b) => ({ bus: b as AnyBus, type: 'Government Bus' as const })),
  ];

  if (all.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {all.map(({ bus, type }, i) => {
        const timing = type === 'College Bus'
          ? `${(bus as CollegeBus).departure_time} — ${(bus as CollegeBus).arrival_time}`
          : (bus as GovernmentBus).timing;
        const destination = type === 'College Bus'
          ? bus.college?.name
          : bus.mapped_college?.name ?? 'Multiple stops';

        return (
          <motion.div
            key={bus.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: Math.min(i * 0.05, 0.3) }}
            className="glass-card p-5"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  type === 'College Bus'
                    ? 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400'
                    : 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400'
                }`}>
                  <Bus className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{bus.bus_no}</p>
                  <Badge variant={type === 'College Bus' ? 'info' : 'warning'} className="mt-0.5">{type}</Badge>
                </div>
              </div>
              {destination && (
                <Link
                  to={`/search-bus?college=${encodeURIComponent(destination)}`}
                  className="text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
                >
                  {destination}
                </Link>
              )}
            </div>

            <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <p className="flex items-start gap-2">
                <RouteIcon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                {bus.route}
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                {bus.stops.join(' → ')}
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                {timing}
              </p>
              {type === 'College Bus' && (bus as CollegeBus).driver_name && (
                <>
                  <p className="flex items-center gap-2">
                    <User className="h-4 w-4 shrink-0 text-slate-400" />
                    {(bus as CollegeBus).driver_name}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                    {(bus as CollegeBus).driver_phone}
                  </p>
                </>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
