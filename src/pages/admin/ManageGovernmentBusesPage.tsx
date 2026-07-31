import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Bus, Building2, Plus, Pencil, Trash2, Search,
} from 'lucide-react';
import { AdminShell, type NavItem } from '@/components/layout/AdminShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { fetchColleges, fetchGovernmentBuses } from '@/lib/data';
import { toastStore, friendlyError } from '@/lib/toast';
import type { College, GovernmentBus } from '@/lib/types';

const navItems: NavItem[] = [
  { to: '/admin/transport', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/transport/buses', label: 'Government Buses', icon: Bus },
  { to: '/admin/transport/profile', label: 'Profile', icon: Building2 },
];

interface FormState {
  bus_no: string;
  route: string;
  stops: string;
  timing: string;
  mapped_college_id: string;
}

const empty: FormState = { bus_no: '', route: '', stops: '', timing: '', mapped_college_id: '' };

export function ManageGovernmentBusesPage() {
  const [buses, setBuses] = useState<GovernmentBus[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GovernmentBus | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [b, c] = await Promise.all([fetchGovernmentBuses(), fetchColleges()]);
      setBuses(b);
      setColleges(c);
    } catch (e) {
      toastStore.error(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = buses.filter((b) => {
    const q = query.trim().toLowerCase();
    return !q || b.bus_no.toLowerCase().includes(q) || b.route.toLowerCase().includes(q);
  });

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setModalOpen(true);
  }

  function openEdit(b: GovernmentBus) {
    setEditing(b);
    setForm({
      bus_no: b.bus_no,
      route: b.route,
      stops: b.stops.join(', '),
      timing: b.timing,
      mapped_college_id: b.mapped_college_id ?? '',
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.rpc('save_government_bus', {
        p_bus_no: form.bus_no,
        p_route: form.route,
        p_stops: form.stops.split(',').map((s) => s.trim()).filter(Boolean),
        p_timing: form.timing,
        p_mapped_college_id: form.mapped_college_id || null,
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
      const { error } = await supabase.rpc('delete_government_bus', { p_id: deleteId });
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
    <AdminShell navItems={navItems} brandLabel="Transport Admin" roleLabel="Transport Admin">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Government Buses</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage public bus routes and map them to colleges</p>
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
            title="No government buses yet"
            description="Add your first government bus route and map it to a college."
            actionLabel="Add bus"
            onAction={openCreate}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((b, i) => {
              const college = colleges.find((c) => c.id === b.mapped_college_id);
              return (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(i * 0.04, 0.2) }}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
                      <Bus className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white">{b.bus_no}</p>
                      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{b.route}</p>
                      <p className="mt-0.5 text-xs text-slate-400">Timings: {b.timing}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={college ? 'warning' : 'neutral'}>{college?.name ?? 'Unmapped'}</Badge>
                    <Button variant="outline" size="sm" onClick={() => openEdit(b)}><Pencil className="h-4 w-4" /> Edit</Button>
                    <Button variant="danger" size="sm" onClick={() => setDeleteId(b.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit government bus' : 'Add government bus'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" form="govbus-form" loading={saving}>
              {editing ? 'Save changes' : 'Add bus'}
            </Button>
          </>
        }
      >
        <form id="govbus-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Bus number" required value={form.bus_no} onChange={(e) => setForm({ ...form, bus_no: e.target.value })} placeholder="e.g. TN-23 4521" />
            <Select label="Mapped college" value={form.mapped_college_id} onChange={(e) => setForm({ ...form, mapped_college_id: e.target.value })}>
              <option value="">No college (general route)</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
          <Input label="Route" required value={form.route} onChange={(e) => setForm({ ...form, route: e.target.value })} placeholder="e.g. Gandhipuram -> Avinashi Road -> PSG Tech" />
          <Input
            label="Stops (comma separated)"
            value={form.stops}
            onChange={(e) => setForm({ ...form, stops: e.target.value })}
            placeholder="e.g. Gandhipuram, Avinashi Road, PSG Tech"
          />
          <Input label="Timings" required value={form.timing} onChange={(e) => setForm({ ...form, timing: e.target.value })} placeholder="e.g. 07:30 AM, 08:00 AM, 08:30 AM" />
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        title="Delete bus"
        message="This government bus will be removed from search results. This cannot be undone."
        onConfirm={handleDelete}
        onClose={() => setDeleteId(null)}
        loading={deleting}
      />
    </AdminShell>
  );
}
