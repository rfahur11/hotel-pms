'use client';

import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, AlertCircle, X } from 'lucide-react';
import type { ToastPayload } from '@/lib/toast';

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastPayload[]>([]);

  useEffect(() => {
    function handleToast(event: Event) {
      const customEvent = event as CustomEvent<ToastPayload>;
      if (!customEvent.detail) return;
      const newToast = customEvent.detail;
      setToasts((prev) => [...prev.slice(-4), newToast]);

      // Auto dismiss after 4.5 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 4500);
    }

    window.addEventListener('paradise-toast', handleToast);
    return () => window.removeEventListener('paradise-toast', handleToast);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'warning'
            ? AlertCircle
            : Bell;

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl bg-[#1E2220] text-[#FAF8F5] border border-[#333835] shadow-xl backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-2"
          >
            <div className="p-1.5 rounded-lg bg-[var(--brand-accent)]/20 text-[var(--brand-accent)] shrink-0 mt-0.5 border border-[var(--brand-accent)]/30">
              <Icon className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0 pr-1">
              {toast.title && (
                <p className="text-xs font-semibold text-[#D8C7A8] tracking-wide">
                  {toast.title}
                </p>
              )}
              <p className="text-xs text-[#E6E4DF] leading-relaxed break-words font-medium">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-[#8E9490] hover:text-[#FAF8F5] p-1 rounded transition-colors shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
