import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Building2, Save, Shield } from 'lucide-react';
import { AdminShell, type NavItem } from '@/components/layout/AdminShell';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { fetchColleges } from '@/lib/data';
import { toastStore, friendlyError } from '@/lib/toast';
import type { College } from '@/lib/types';

const roleLabels: Record<string, string> = {
  super_admin: 'Super Admin',
  college_admin: 'College Admin',
  transport_admin: 'Transport Admin',
};

const roleBadge = {
  super_admin: 'info' as const,
  college_admin: 'success' as const,
  transport_admin: 'warning' as const,
};

interface ProfilePageProps {
  navItems: NavItem[];
  brandLabel: string;
  roleLabel: string;
}

export function ProfilePage({ navItems, brandLabel, roleLabel }: ProfilePageProps) {
  const { profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [college, setCollege] = useState<College | null>(null);

  useEffect(() => {
    if (profile?.college_id) {
      fetchColleges().then((cols) => setCollege(cols.find((c) => c.id === profile.college_id) ?? null));
    }
  }, [profile?.college_id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase.from('profiles').update({ name }).eq('id', profile?.id);
      if (error) throw error;
      await refreshProfile();
      toastStore.success('Profile updated');
    } catch (err) {
      toastStore.error(friendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  if (!profile) return null;

  return (
    <AdminShell navItems={navItems} brandLabel={brandLabel} roleLabel={roleLabel}>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage your account details</p>
      </motion.div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <form onSubmit={handleSave} className="glass-card space-y-5 p-6">
            <Input
              label="Display name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              icon={<User className="h-4 w-4" />}
            />
            <Input
              label="Email"
              value={profile.email}
              disabled
              icon={<Mail className="h-4 w-4" />}
            />
            {college && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                <p className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  Linked to <span className="font-semibold">{college.name}</span>
                </p>
              </div>
            )}
            <Button type="submit" loading={saving}><Save className="h-4 w-4" /> Save changes</Button>
          </form>
        </div>

        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Account role</h3>
          <div className="mt-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <Badge variant={roleBadge[profile.role]}>{roleLabels[profile.role]}</Badge>
              <p className="mt-1 text-xs text-slate-400">Your role determines what you can access.</p>
            </div>
          </div>
          <div className="mt-5 space-y-2 text-sm text-slate-500 dark:text-slate-400">
            <p>Member since {new Date(profile.created_at).toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
