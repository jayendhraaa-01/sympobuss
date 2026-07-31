import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';
import { toastStore } from '@/lib/toast';

interface ToastItem {
  id: number;
  message: string;
  variant: 'success' | 'error' | 'info';
}

const icons: Record<ToastItem['variant'], React.ReactNode> = {
  success: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
  error: <XCircle className="h-5 w-5 text-red-500" />,
  info: <Info className="h-5 w-5 text-sky-500" />,
};

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const unsubscribe = toastStore.subscribe((t) => setToasts(t));
    return unsubscribe;
  }, []);

  return createPortal(
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2.5">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-start gap-3 rounded-xl bg-white px-4 py-3 shadow-lg ring-1 ring-slate-200 animate-fade-in dark:bg-slate-900 dark:ring-slate-800 min-w-72 max-w-sm"
        >
          {icons[t.variant]}
          <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">{t.message}</p>
          <button
            onClick={() => toastStore.dismiss(t.id)}
            className="text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
