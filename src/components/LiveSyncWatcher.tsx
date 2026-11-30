'use client';

import { usePathname } from 'next/navigation';
import { useLanguage } from '@/lib/i18n';
import { useServerlessLiveSync } from '@/hooks/useServerlessLiveSync';
import { ToastContainer } from '@/components/ui/ToastContainer';

interface LiveSyncWatcherProps {
  showToasts?: boolean;
}

export function LiveSyncWatcher({ showToasts }: LiveSyncWatcherProps) {
  const pathname = usePathname();
  const isPms = pathname?.startsWith('/pms') ?? false;
  const shouldShowToasts = showToasts ?? isPms;
  const { locale } = useLanguage();

  useServerlessLiveSync({
    enabled: true,
    intervalMs: 10_000,
    showToasts: shouldShowToasts,
    locale,
  });

  return <ToastContainer />;
}
