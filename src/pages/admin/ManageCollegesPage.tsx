import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Building2, Users, CalendarClock, ShieldCheck, Plus, Pencil, Trash2, MapPin, Globe,
} from 'lucide-react';
import { AdminShell, type NavItem } from '@/components/layout/AdminShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { supabase } from '@/lib/supabase';
import { fetchColleges, fetchSymposiums } from '@/lib/data';
import { toastStore, friendlyError } from '@/lib/toast';
import type { College, Symposium } from '@/lib/types';

const navItems: NavItem[] = [
  { to: '/admin/super', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/super/colleges', label: 'Manage Colleges', icon: Building2 },
  { to: '/admin/super/admins', label: 'Manage Admins', icon: Users },
  { to: '/admin/super/reports', label: 'Reports', icon: CalendarClock },
  { to: '/admin/super/profile', label: 'Profile', icon: ShieldCheck },
];

interface FormState {
  name: string;
  location: string;
  logo_url: string;
  website: string;
}

const empty: FormState = { name: '', location: '', logo_url: '', website: '' };

export function ManageCollegesPage() {
  const [colleges, setColleges] = useState<College[]>([]);
  const [symposiums, setSymposiums] = useState<Symposium[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<College | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [c, s] = await Promise.all([fetchColleges(), fetchSymposiums()]);
      setColleges(c);
      setSymposiums(s);
    } catch (e) {
      toastStore.error(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setForm(empty);
    setModalOpen(true);
  }

  function openEdit(c: College) {
    setEditing(c);
    setForm({
      name: c.name,
      location: c.location ?? '',
      logo_url: c.logo_url ?? '',
      website: c.website ?? '',
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.rpc('upsert_college', {
        p_name: form.name,
        p_location: form.location,
        p_logo_url: form.logo_url,
        p_website: form.website,
        p_id: editing?.id ?? null,
      });
      if (error) throw error;
      toastStore.success(editing ? 'College updated' : 'College added');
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
      const { error } = await supabase.rpc('delete_college', { p_id: deleteId });
      if (error) throw error;
      toastStore.success('College deleted');
      setDeleteId(null);
      await load();
    } catch (err) {
      toastStore.error(friendlyError(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AdminShell navItems={navItems} brandLabel="Super Admin" roleLabel="Super Admin">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Manage Colleges</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Add, edit and remove partner colleges</p>
        </div>
        <Button onClick={openCreate} size="sm"><Plus className="h-4 w-4" /> Add college</Button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44 w-full rounded-2xl" />)}
          </div>
        ) : colleges.length === 0 ? (
          <EmptyState
            title="No colleges yet"
            description="Add your first college to start publishing symposiums."
            actionLabel="Add college"
            onAction={openCreate}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {colleges.map((c, i) => {
              const count = symposiums.filter((s) => s.college_id === c.id).length;
              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(i * 0.05, 0.3) }}
                  className="glass-card p-5"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => openEdit(c)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-sky-600 dark:hover:bg-slate-800">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => setDeleteId(c.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">{c.name}</h3>
                  <div className="mt-2 space-y-1 text-sm text-slate-500 dark:text-slate-400">
                    {c.location && <p className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {c.location}</p>}
                    {c.website && (
                      <p className="flex items-center gap-1.5 truncate">
                        <Globe className="h-4 w-4 shrink-0" />
                        <a href={c.website} target="_blank" rel="noopener noreferrer" className="truncate hover:text-sky-600 dark:hover:text-sky-400">
                          {c.website.replace(/^https?:\/\//, '')}
                        </a>
                      </p>
                    )}
                  </div>
                  <div className="mt-3">
                    <Badge variant="info">{count} symposium{count !== 1 ? 's' : ''}</Badge>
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
        title={editing ? 'Edit college' : 'Add college'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" form="college-form" loading={saving}>
              {editing ? 'Save changes' : 'Add college'}
            </Button>
          </>
        }
      >
        <form id="college-form" onSubmit={handleSave} className="space-y-4">
          <Input label="College name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. PSG College of Technology" />
          <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Coimbatore, Tamil Nadu" icon={<MapPin className="h-4 w-4" />} />
          <Input label="Website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." icon={<Globe className="h-4 w-4" />} />
          <Input label="Logo URL" value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="https://..." />
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        title="Delete college"
        message="Deleting this college will also remove all its symposiums and buses. This cannot be undone."
        onConfirm={handleDelete}
        onClose={() => setDeleteId(null)}
        loading={deleting}
      />
    </AdminShell>
  );
}
