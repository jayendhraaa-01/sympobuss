import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bus, Shield, Mail, Lock, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth, homeForRole } from '@/lib/auth';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { toastStore, friendlyError } from '@/lib/toast';

export function LoginPage() {
  const { signIn, profile, session, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && session && profile) {
      navigate(homeForRole(profile.role), { replace: true });
    }
  }, [loading, session, profile, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const result = await signIn(email.trim(), password);
    setSubmitting(false);
    if (result.error) {
      setError(friendlyError({ message: result.error }));
      return;
    }

    if (result.redirect) {
      navigate(result.redirect, { replace: true });
      return;
    }

    toastStore.success('Welcome back!');
  };

  return (
    <div className="flex min-h-screen">
      {/* Left panel */}
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white">
              <Bus className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-white">
              Sympo<span className="text-sky-400">Bus</span>
            </span>
          </Link>
          <div>
            <h1 className="text-3xl font-bold leading-tight text-white">
              Manage symposiums &<br />bus routes in one place
            </h1>
            <p className="mt-4 max-w-md text-slate-300">
              College admins publish events, transport admins manage government bus routes,
              and super admins oversee everything — all secured with role-based access.
            </p>
            <div className="mt-8 space-y-3">
              {['College Admin', 'Transport Admin', 'Super Admin'].map((r) => (
                <div key={r} className="flex items-center gap-3 text-sm text-slate-200">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10">
                    <Shield className="h-4 w-4 text-sky-400" />
                  </div>
                  {r} access
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-400">© {new Date().getFullYear()} SympoBus. Final-year college project.</p>
        </div>
      </div>

      {/* Right panel - form */}
      <div className="flex w-full flex-col justify-center px-6 py-12 sm:px-12 lg:w-1/2">
        <div className="mx-auto w-full max-w-sm">
          <Link to="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white">
              <Bus className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-slate-900 dark:text-white">
              Sympo<span className="text-sky-600 dark:text-sky-400">Bus</span>
            </span>
          </Link>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Admin sign in</h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Enter your credentials to access the dashboard
            </p>
          </motion.div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <Input
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu"
              icon={<Mail className="h-4 w-4" />}
            />
            <Input
              label="Password"
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              icon={<Lock className="h-4 w-4" />}
            />

            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <Button type="submit" size="lg" loading={submitting} className="w-full">
              Sign in
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Demo accounts</p>
            <div className="mt-2 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              <p><span className="font-semibold text-slate-700 dark:text-slate-300">Super Admin:</span> superadmin@symobus.in / SuperAdmin@123</p>
              <p><span className="font-semibold text-slate-700 dark:text-slate-300">College Admin:</span> psgadmin@symobus.in / CollegeAdmin@123</p>
              <p><span className="font-semibold text-slate-700 dark:text-slate-300">Transport Admin:</span> transportadmin@symobus.in / TransportAdmin@123</p>
            </div>
          </div>

          <Link to="/" className="mt-6 block text-center text-sm text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400">
            ← Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
