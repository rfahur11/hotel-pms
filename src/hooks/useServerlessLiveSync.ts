'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { SyncPulsePayload } from '@/services/sync';
import { showToast } from '@/lib/toast';
import {
  PARADISE_DATA_INVALIDATED_EVENT,
  PARADISE_SYNC_CHANNEL,
  triggerLocalDataInvalidation,
} from '@/lib/broadcast';

export interface UseServerlessLiveSyncOptions {
  enabled?: boolean;
  intervalMs?: number;
  showToasts?: boolean;
  locale?: 'id' | 'en';
  onDelta?: (current: SyncPulsePayload, previous: SyncPulsePayload) => void;
}

export function isInputOrModalFocused(): boolean {
  if (typeof document === 'undefined') return false;
  const active = document.activeElement;
  if (!active) return false;
  const tag = active.tagName.toLowerCase();
  if (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    active.hasAttribute('contenteditable')
  ) {
    return true;
  }
  if (active.closest('[role="dialog"]') || active.closest('dialog')) {
    return true;
  }
  return false;
}

export function detectDeltaCategory(
  current: SyncPulsePayload,
  prev: SyncPulsePayload,
  locale: 'id' | 'en' = 'id'
): string | null {
  const isEn = locale === 'en';

  // 1. New reservation received
  if (current.r[1] > prev.r[1]) {
    return isEn ? 'New room reservation received' : 'Pesanan kamar baru masuk';
  }
  // 2. Reservation updated (status change or cancellation)
  if (current.r[0] > prev.r[0] || current.r[1] !== prev.r[1]) {
    return isEn ? 'Room reservation status updated' : 'Status reservasi kamar diperbarui';
  }
  // 3. New ballroom inquiry received
  if (current.b[1] > prev.b[1]) {
    return isEn ? 'New Ballroom inquiry received' : 'Permintaan Ballroom baru masuk';
  }
  // 4. Ballroom inquiry updated
  if (current.b[0] > prev.b[0] || current.b[1] !== prev.b[1]) {
    return isEn ? 'Ballroom inquiry status updated' : 'Status permintaan Ballroom diperbarui';
  }
  // 5. Physical room status or floor configuration changed
  if (current.m[0] > prev.m[0] || current.m[1] !== prev.m[1]) {
    return isEn ? 'Physical room status updated' : 'Status kamar fisik diperbarui';
  }
  // 6. Social video added or changed
  if (current.v[0] > prev.v[0] || current.v[1] !== prev.v[1]) {
    return isEn ? 'Social video highlights updated' : 'Galeri video sosial diperbarui';
  }
  // 7. Hotel settings or branding updated
  if (current.s > prev.s) {
    return isEn ? 'Hotel settings updated' : 'Pengaturan hotel diperbarui';
  }

  return null;
}

export function useServerlessLiveSync({
  enabled = true,
  intervalMs = 10_000,
  showToasts = true,
  locale = 'id',
  onDelta,
}: UseServerlessLiveSyncOptions = {}) {
  const router = useRouter();
  const lastFingerprint = useRef<SyncPulsePayload | null>(null);
  const isFetching = useRef(false);

  const checkPulse = useCallback(async () => {
    if (!enabled) return;
    if (typeof document === 'undefined') return;

    // Gate 1: Check document visibility
    if (document.visibilityState !== 'visible') {
      return;
    }

    // Gate 2: Skip polling if an input, form, or dialog is currently focused
    if (isInputOrModalFocused()) {
      return;
    }

    if (isFetching.current) return;
    isFetching.current = true;

    try {
      const res = await fetch('/api/sync/pulse', {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-store',
        },
      });

      if (!res.ok) return;

      const current: SyncPulsePayload = await res.json();

      // On initial poll, store fingerprint as baseline without refreshing or alerting
      if (!lastFingerprint.current) {
        lastFingerprint.current = current;
        return;
      }

      const prev = lastFingerprint.current;
      const deltaMsg = detectDeltaCategory(current, prev, locale);

      if (deltaMsg) {
        lastFingerprint.current = current;
        router.refresh();
        triggerLocalDataInvalidation();

        if (showToasts) {
          showToast(
            deltaMsg,
            locale === 'en' ? 'Live Delta-Sync' : 'Sinkronisasi Otomatis',
            'info'
          );
        }

        if (onDelta) {
          onDelta(current, prev);
        }
      }
    } catch {
      // Fail silently on transient network blip without breaking page interaction
    } finally {
      isFetching.current = false;
    }
  }, [enabled, locale, onDelta, router, showToasts]);

  useEffect(() => {
    if (!enabled) return;

    // Run baseline check immediately on mount
    checkPulse();

    // 10s interval poll
    const timer = setInterval(() => {
      checkPulse();
    }, intervalMs);

    // Immediate check on tab focus or visibility regain
    function handleVisibilityOrFocus() {
      if (document.visibilityState === 'visible') {
        checkPulse();
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    // Instant Cross-Tab Sync via BroadcastChannel (<100ms)
    let broadcastChannel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        broadcastChannel = new BroadcastChannel(PARADISE_SYNC_CHANNEL);
        broadcastChannel.onmessage = () => {
          // Immediately trigger local client state refetches
          triggerLocalDataInvalidation();
          // Immediately refresh active Next.js server components
          router.refresh();
          // Immediately fetch pulse to sync local fingerprint ref
          checkPulse();
        };
      } catch {
        // Fallback gracefully if BroadcastChannel blocked by browser security policy
      }
    }

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      broadcastChannel?.close();
    };
  }, [checkPulse, enabled, intervalMs, router]);

  return {
    checkNow: checkPulse,
    getLastFingerprint: () => lastFingerprint.current,
  };
}

/**
 * Reusable hook for Client Component pages (like Meja Depan / Front Desk,
 * Room Board, or Rooms Management) to automatically re-fetch their data
 * whenever LiveSync detects a delta or receives a cross-tab BroadcastChannel message.
 */
export function useOnDataInvalidated(callback: () => void) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    function handleInvalidate() {
      callback();
    }
    window.addEventListener(PARADISE_DATA_INVALIDATED_EVENT, handleInvalidate);
    return () => {
      window.removeEventListener(
        PARADISE_DATA_INVALIDATED_EVENT,
        handleInvalidate
      );
    };
  }, [callback]);
}
