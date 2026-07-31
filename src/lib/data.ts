import { supabase } from './supabase';
import type { BusSearchResult, College, CollegeBus, GovernmentBus, Symposium } from './types';

export async function fetchColleges(): Promise<College[]> {
  const { data, error } = await supabase.from('colleges').select('*').order('name');
  if (error) throw error;
  return (data as College[]) ?? [];
}

export async function fetchSymposiums(): Promise<Symposium[]> {
  const { data, error } = await supabase
    .from('symposiums')
    .select('*, college:colleges(*)')
    .order('date', { ascending: true });
  if (error) throw error;
  return (data as Symposium[]) ?? [];
}

export async function fetchSymposium(id: string): Promise<Symposium | null> {
  const { data, error } = await supabase
    .from('symposiums')
    .select('*, college:colleges(*)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return (data as Symposium) ?? null;
}

export async function fetchCollegeBuses(collegeId?: string): Promise<CollegeBus[]> {
  let query = supabase.from('college_buses').select('*, college:colleges(*)');
  if (collegeId) query = query.eq('college_id', collegeId);
  const { data, error } = await query.order('bus_no');
  if (error) throw error;
  return (data as CollegeBus[]) ?? [];
}

export async function fetchGovernmentBuses(collegeId?: string): Promise<GovernmentBus[]> {
  let query = supabase.from('government_buses').select('*, mapped_college:colleges(*)');
  if (collegeId) query = query.eq('mapped_college_id', collegeId);
  const { data, error } = await query.order('bus_no');
  if (error) throw error;
  return (data as GovernmentBus[]) ?? [];
}

export function searchBuses(
  collegeBuses: CollegeBus[],
  govBuses: GovernmentBus[],
  query: string,
): BusSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const matches = (haystack: string) => haystack.toLowerCase().includes(q);

  const collegeResults: BusSearchResult[] = collegeBuses
    .filter(
      (b) =>
        matches(b.bus_no) ||
        matches(b.route) ||
        matches(b.college?.name ?? '') ||
        b.stops.some((s) => matches(s)),
    )
    .map((b) => ({
      id: b.id,
      bus_no: b.bus_no,
      route: b.route,
      stops: b.stops,
      timing: `${b.departure_time} - ${b.arrival_time}`,
      destination: b.college?.name ?? '',
      type: 'College Bus' as const,
    }));

  const govResults: BusSearchResult[] = govBuses
    .filter(
      (b) =>
        matches(b.bus_no) ||
        matches(b.route) ||
        matches(b.mapped_college?.name ?? '') ||
        b.stops.some((s) => matches(s)),
    )
    .map((b) => ({
      id: b.id,
      bus_no: b.bus_no,
      route: b.route,
      stops: b.stops,
      timing: b.timing,
      destination: b.mapped_college?.name ?? 'Multiple stops',
      type: 'Government Bus' as const,
    }));

  return [...collegeResults, ...govResults];
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function isUpcoming(iso: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(iso) >= today;
}
