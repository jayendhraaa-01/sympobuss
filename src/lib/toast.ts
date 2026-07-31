import type { Role } from './types';

type ToastVariant = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  message: string;
  variant: ToastVariant;
}

type Listener = (toasts: Toast[]) => void;

let toasts: Toast[] = [];
let listeners: Listener[] = [];
let counter = 0;

function emit() {
  for (const l of listeners) l([...toasts]);
}

export const toastStore = {
  subscribe(listener: Listener): () => void {
    listeners.push(listener);
    listener([...toasts]);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  },
  show(message: string, variant: ToastVariant = 'info'): number {
    const id = ++counter;
    toasts = [...toasts, { id, message, variant }];
    emit();
    setTimeout(() => toastStore.dismiss(id), 4000);
    return id;
  },
  success(message: string) {
    return this.show(message, 'success');
  },
  error(message: string) {
    return this.show(message, 'error');
  },
  dismiss(id: number) {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  },
};

export function friendlyError(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const msg = String((error as { message: string }).message).trim();
    if (!msg) return 'Something went wrong. Please try again.';
    if (msg.includes('Not authorized')) return 'You are not allowed to perform this action.';
    if (msg.includes('Invalid login credentials') || msg.includes('Invalid credentials') || msg.includes('invalid_grant')) return 'Invalid email or password.';
    if (msg.includes('Email not confirmed')) return 'This account has not been confirmed.';
    if (msg.includes('User not found')) return 'No account found with that email.';
    if (msg.includes('rate limit') || msg.includes('too many')) return 'Too many attempts. Please wait a moment and try again.';
    return msg;
  }
  return 'Something went wrong. Please try again.';
}

export type { Role };
