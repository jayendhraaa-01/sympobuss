import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, CalendarClock, Bus, User, Plus, Pencil, Trash2, Search, Calendar, Eye,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminShell, type NavItem } from '@/components/layout/AdminShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { fetchSymposiums, formatDate, isUpcoming } from '@/lib/data';
import { toastStore, friendlyError } from '@/lib/toast';
import type { Symposium } from '@/lib/types';

const navItems: NavItem[] = [
  { to: '/admin/college', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/college/symposiums', label: 'Manage Symposiums', icon: CalendarClock },
  { to: '/admin/college/buses', label: 'Manage College Buses', icon: Bus },
  { to: '/admin/college/profile', label: 'Profile', icon: User },
];

interface FormState {
  title: string;
  description: string;
  poster_url: string;
  date: string;
  time: string;
  venue: string;
  department: string;
  registration_link: string;
  coordinator_name: string;
  coordinator_phone: string;
}

const empty: FormState = {
  title: '', description: '', poster_url: '', date: '', time: '',
  venue: '', department: '', registration_link: '', coordinator_name: '', coordinator_phone: '',
};

const PER_PAGE = 6;

export function ManageSymposiumsPage() {
  const { profile } = useAuth();
  const [symposiums, setSymposiums] = useState<Symposium[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Symposium | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const syms = await fetchSymposiums();
      setSymposiums(syms.filter((s) => s.college_id === profile?.college_id));
    } catch (e) {
      toastStore.error(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [profile?.college_id]);

  const filtered = symposiums.filter((s) => {
    const q = query.trim().toLowerCase();
    return !q || s.title.toLowerCase().includes(q) || s.department.toLowerCase().includes(q);
  });
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const current = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setModalOpen(true);
  }

  function openEdit(s: Symposium) {
    setEditing(s);
    setForm({
      title: s.title,
      description: s.description,
      poster_url: s.poster_url ?? '',
      date: s.date,
      time: s.time,
      venue: s.venue,
      department: s.department,
      registration_link: s.registration_link,
      coordinator_name: s.coordinator_name,
      coordinator_phone: s.coordinator_phone,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile?.college_id) return;
    setSaving(true);
    try {
      const { error } = await supabase.rpc('save_symposium', {
        p_title: form.title,
        p_college_id: profile.college_id,
        p_date: form.date,
        p_description: form.description,
        p_poster_url: form.poster_url,
        p_time: form.time,
        p_venue: form.venue,
        p_department: form.department,
        p_registration_link: form.registration_link,
        p_coordinator_name: form.coordinator_name,
        p_coordinator_phone: form.coordinator_phone,
        p_id: editing?.id ?? null,
      });
      if (error) throw error;
      toastStore.success(editing ? 'Symposium updated' : 'Symposium created');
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
      const { error } = await supabase.rpc('delete_symposium', { p_id: deleteId });
      if (error) throw error;
      toastStore.success('Symposium deleted');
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Manage Symposiums</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Create, edit and remove your college's events</p>
        </div>
        <Button onClick={openCreate} size="sm"><Plus className="h-4 w-4" /> New symposium</Button>
      </div>

      <div className="mt-6">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search by title or department..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
          </div>
        ) : current.length === 0 ? (
          <EmptyState
            title="No symposiums yet"
            description="Create your first symposium to publish it to students."
            actionLabel="Create symposium"
            onAction={openCreate}
          />
        ) : (
          <div className="space-y-3">
            {current.map((s, i) => (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(i * 0.04, 0.2) }}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  {s.poster_url ? (
                    <img src={s.poster_url} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                      <Calendar className="h-5 w-5 text-slate-400" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">{s.title}</p>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      {s.department} · {formatDate(s.date)} · {s.time}
                    </p>
                    <div className="mt-1.5">
                      {isUpcoming(s.date) ? <Badge variant="success">Upcoming</Badge> : <Badge variant="neutral">Past</Badge>}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link to={`/symposiums/${s.id}`} target="_blank">
                    <Button variant="ghost" size="sm"><Eye className="h-4 w-4" /> View</Button>
                  </Link>
                  <Button variant="outline" size="sm" onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /> Edit</Button>
                  <Button variant="danger" size="sm" onClick={() => setDeleteId(s.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {!loading && totalPages > 1 && (
        <div className="mt-8">
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}

      {/* Create/Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit symposium' : 'New symposium'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" form="symposium-form" loading={saving}>
              {editing ? 'Save changes' : 'Create symposium'}
            </Button>
          </>
        }
      >
        <form id="symposium-form" onSubmit={handleSave} className="space-y-4">
          <Input
            label="Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. CyberFest 2026"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Department"
              required
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              placeholder="e.g. Information Technology"
            />
            <Input
              label="Venue"
              required
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="e.g. PSG Auditorium"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Date"
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <Input
              label="Time"
              required
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
              placeholder="e.g. 09:00 AM"
            />
          </div>
          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe the symposium, theme, and highlights..."
          />
          <Input
            label="Poster image URL"
            value={form.poster_url}
            onChange={(e) => setForm({ ...form, poster_url: e.target.value })}
            placeholder="https://..."
          />
          {form.poster_url && (
            <img src={form.poster_url} alt="Poster preview" className="h-40 w-full rounded-xl object-cover" />
          )}
          <Input
            label="Registration link"
            value={form.registration_link}
            onChange={(e) => setForm({ ...form, registration_link: e.target.value })}
            placeholder="https://example.com/register"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Coordinator name"
              value={form.coordinator_name}
              onChange={(e) => setForm({ ...form, coordinator_name: e.target.value })}
              placeholder="e.g. Dr. Lakshmi"
            />
            <Input
              label="Coordinator phone"
              value={form.coordinator_phone}
              onChange={(e) => setForm({ ...form, coordinator_phone: e.target.value })}
              placeholder="e.g. 9876543210"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        title="Delete symposium"
        message="This will permanently remove the symposium and it will no longer be visible to students. This cannot be undone."
        onConfirm={handleDelete}
        onClose={() => setDeleteId(null)}
        loading={deleting}
      />
    </AdminShell>
  );
}
