import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Building2, Users, CalendarClock, ShieldCheck,
  Plus, Trash2, Search, Shield, Mail, User as UserIcon,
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
import { fetchColleges } from '@/lib/data';
import { toastStore, friendlyError } from '@/lib/toast';
import type { College, Profile, Role } from '@/lib/types';

const navItems: NavItem[] = [
  { to: '/admin/super', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/super/colleges', label: 'Manage Colleges', icon: Building2 },
  { to: '/admin/super/admins', label: 'Manage Admins', icon: Users },
  { to: '/admin/super/reports', label: 'Reports', icon: CalendarClock },
  { to: '/admin/super/profile', label: 'Profile', icon: ShieldCheck },
];

const roleConfig: Record<Role, { variant: 'info' | 'success' | 'warning'; label: string }> = {
  super_admin: { variant: 'info', label: 'Super Admin' },
  college_admin: { variant: 'success', label: 'College Admin' },
  transport_admin: { variant: 'warning', label: 'Transport Admin' },
};

interface FormState {
  name: string;
  email: string;
  password: string;
  role: Role;
  college_id: string;
}

const empty: FormState = { name: '', email: '', password: '', role: 'college_admin', college_id: '' };

export function ManageAdminsPage() {
  const { profile: current } = useAuth();
  const [admins, setAdmins] = useState<Profile[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(empty);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Profile | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        fetchColleges(),
      ]);
      if (p.error) throw p.error;
      setAdmins((p.data as Profile[]) ?? []);
      setColleges(c);
    } catch (e) {
      toastStore.error(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = admins.filter((a) => {
    const q = query.trim().toLowerCase();
    return !q || a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.role.includes(q);
  });

  function openCreate() {
    setForm(empty);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.rpc('create_admin_user', {
        p_email: form.email,
        p_password: form.password,
        p_name: form.name,
        p_role: form.role,
        p_college_id: form.role === 'college_admin' ? form.college_id || null : null,
      });
      if (error) throw error;
      toastStore.success('Admin account created');
      setModalOpen(false);
      await load();
    } catch (err) {
      toastStore.error(friendlyError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase.rpc('delete_admin_user', { p_user_id: deleteTarget.id });
      if (error) throw error;
      toastStore.success('Admin account deleted');
      setDeleteTarget(null);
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Manage Admins</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Create and remove admin accounts</p>
        </div>
        <Button onClick={openCreate} size="sm"><Plus className="h-4 w-4" /> Add admin</Button>
      </div>

      <div className="mt-6">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email or role..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState title="No admin accounts" description="Create your first admin account to get started." actionLabel="Add admin" onAction={openCreate} />
        ) : (
          <div className="space-y-3">
            {filtered.map((a, i) => {
              const cfg = roleConfig[a.role];
              const college = colleges.find((c) => c.id === a.college_id);
              const isSelf = a.id === current?.id;
              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(i * 0.04, 0.2) }}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-sm font-bold text-white">
                      {a.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900 dark:text-white">
                        {a.name}
                        {isSelf && <span className="ml-2 text-xs font-normal text-slate-400">(you)</span>}
                      </p>
                      <p className="truncate text-sm text-slate-500 dark:text-slate-400">{a.email}</p>
                      {college && <p className="truncate text-xs text-slate-400">{college.name}</p>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={cfg.variant}>{cfg.label}</Badge>
                    {!isSelf && (
                      <Button variant="danger" size="sm" onClick={() => setDeleteTarget(a)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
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
        title="Add admin account"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" form="admin-form" loading={saving}>Create account</Button>
          </>
        }
      >
        <form id="admin-form" onSubmit={handleSave} className="space-y-4">
          <Input label="Full name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. PSG Admin" icon={<UserIcon className="h-4 w-4" />} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="admin@college.edu" icon={<Mail className="h-4 w-4" />} />
          <Input label="Password" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimum 8 characters" icon={<Shield className="h-4 w-4" />} />
          <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            <option value="college_admin">College Admin</option>
            <option value="transport_admin">Transport Admin</option>
            <option value="super_admin">Super Admin</option>
          </Select>
          {form.role === 'college_admin' && (
            <Select label="College" required value={form.college_id} onChange={(e) => setForm({ ...form, college_id: e.target.value })}>
              <option value="">Select a college</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete admin account"
        message={`This will permanently remove ${deleteTarget?.name}'s account. They will no longer be able to sign in. This cannot be undone.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </AdminShell>
  );
}
