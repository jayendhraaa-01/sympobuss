import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, CalendarClock, Bus, User, Plus, Pencil, Trash2, Search, Phone, UserCircle,
} from 'lucide-react';
import { AdminShell, type NavItem } from '@/components/layout/AdminShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { fetchCollegeBuses } from '@/lib/data';
import { toastStore, friendlyError } from '@/lib/toast';
import type { CollegeBus } from '@/lib/types';

const navItems: NavItem[] = [
  { to: '/admin/college', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/college/symposiums', label: 'Manage Symposiums', icon: CalendarClock },
  { to: '/admin/college/buses', label: 'Manage College Buses', icon: Bus },
  { to: '/admin/college/profile', label: 'Profile', icon: User },
];

interface FormState {
  bus_no: string;
  route: string;
  stops: string;
  departure_time: string;
  arrival_time: string;
  driver_name: string;
  driver_phone: string;
}

const empty: FormState = {
  bus_no: '', route: '', stops: '', departure_time: '', arrival_time: '', driver_name: '', driver_phone: '',
};

export function ManageCollegeBusesPage() {
  const { profile } = useAuth();
  const [buses, setBuses] = useState<CollegeBus[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CollegeBus | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    if (!profile?.college_id) { setLoading(false); return; }
    setLoading(true);
    try {
      setBuses(await fetchCollegeBuses(profile.college_id));
    } catch (e) {
      toastStore.error(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [profile?.college_id]);

  const filtered = buses.filter((b) => {
    const q = query.trim().toLowerCase();
    return !q || b.bus_no.toLowerCase().includes(q) || b.route.toLowerCase().includes(q);
  });

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setModalOpen(true);
  }

  function openEdit(b: CollegeBus) {
    setEditing(b);
    setForm({
      bus_no: b.bus_no,
      route: b.route,
      stops: b.stops.join(', '),
      departure_time: b.departure_time,
      arrival_time: b.arrival_time,
      driver_name: b.driver_name,
      driver_phone: b.driver_phone,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile?.college_id) return;
    setSaving(true);
    try {
      const { error } = await supabase.rpc('save_college_bus', {
        p_bus_no: form.bus_no,
        p_college_id: profile.college_id,
        p_route: form.route,
        p_stops: form.stops.split(',').map((s) => s.trim()).filter(Boolean),
        p_departure_time: form.departure_time,
        p_arrival_time: form.arrival_time,
        p_driver_name: form.driver_name,
        p_driver_phone: form.driver_phone,
        p_id: editing?.id ?? null,
      });
      if (error) throw error;
      toastStore.success(editing ? 'Bus updated' : 'Bus added');
      setModalOpen(false);
      await load();
    } catch (err) {
      toastStore.error(friendlyError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const { error } = await supabase.rpc('delete_college_bus', { p_id: deleteId });
      if (error) throw error;
      toastStore.success('Bus deleted');
      setDeleteId(null);
      await load();
    } catch (err) {
      toastStore.error(friendlyError(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AdminShell navItems={navItems} brandLabel="College Admin" roleLabel="College Admin">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Manage College Buses</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Add and edit buses operated by your college</p>
        </div>
        <Button onClick={openCreate} size="sm"><Plus className="h-4 w-4" /> Add bus</Button>
      </div>

      <div className="mt-6">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by bus number or route..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No college buses yet"
            description="Add your first college bus so students can find the route to your events."
            actionLabel="Add bus"
            onAction={openCreate}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((b, i) => (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(i * 0.04, 0.2) }}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
                    <Bus className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">{b.bus_no}</p>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{b.route}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {b.departure_time} → {b.arrival_time}
                      {b.driver_name && ` · ${b.driver_name}`}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(b)}><Pencil className="h-4 w-4" /> Edit</Button>
                  <Button variant="danger" size="sm" onClick={() => setDeleteId(b.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit college bus' : 'Add college bus'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" form="bus-form" loading={saving}>
              {editing ? 'Save changes' : 'Add bus'}
            </Button>
          </>
        }
      >
        <form id="bus-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Bus number" required value={form.bus_no} onChange={(e) => setForm({ ...form, bus_no: e.target.value })} placeholder="e.g. PSG-01" />
            <Input label="Route" required value={form.route} onChange={(e) => setForm({ ...form, route: e.target.value })} placeholder="e.g. Gandhipuram -> PSG Tech" />
          </div>
          <Input
            label="Stops (comma separated)"
            value={form.stops}
            onChange={(e) => setForm({ ...form, stops: e.target.value })}
            placeholder="e.g. Gandhipuram, RS Puram, PSG Tech"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Departure time" required value={form.departure_time} onChange={(e) => setForm({ ...form, departure_time: e.target.value })} placeholder="e.g. 07:45 AM" />
            <Input label="Arrival time" required value={form.arrival_time} onChange={(e) => setForm({ ...form, arrival_time: e.target.value })} placeholder="e.g. 08:30 AM" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Driver name" value={form.driver_name} onChange={(e) => setForm({ ...form, driver_name: e.target.value })} placeholder="e.g. Ramesh" icon={<UserCircle className="h-4 w-4" />} />
            <Input label="Driver phone" value={form.driver_phone} onChange={(e) => setForm({ ...form, driver_phone: e.target.value })} placeholder="e.g. 9876543210" icon={<Phone className="h-4 w-4" />} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        title="Delete bus"
        message="This bus will no longer be shown to students searching for routes. This cannot be undone."
        onConfirm={handleDelete}
        onClose={() => setDeleteId(null)}
        loading={deleting}
      />
    </AdminShell>
  );
}
