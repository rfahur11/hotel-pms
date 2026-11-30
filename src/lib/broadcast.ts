export type BroadcastTopic =
  | 'settings'
  | 'rooms'
  | 'packages'
  | 'ballroom'
  | 'social'
  | 'booking';

export interface ParadiseSyncEvent {
  topic: BroadcastTopic | string;
  timestamp: number;
  data?: unknown;
}

export const PARADISE_SYNC_CHANNEL = 'paradise-sync';
export const PARADISE_DATA_INVALIDATED_EVENT = 'paradise-data-invalidated';

/**
 * Triggers a custom window event in the current tab so client components
 * (such as Meja Depan, Papan Kamar, and Ballroom tabs) immediately refetch their state.
 */
export function triggerLocalDataInvalidation(topic?: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(PARADISE_DATA_INVALIDATED_EVENT, {
      detail: { topic, timestamp: Date.now() },
    })
  );
}

/**
 * Broadcasts a lightweight pulse message to all other open tabs in the same browser,
 * and triggers local invalidation for client state in the current tab.
 * Enables <100ms instant cross-tab UI synchronization.
 */
export function broadcastParadiseSync(
  topic: BroadcastTopic | string,
  data?: unknown
) {
  // Always trigger local invalidation in current tab
  triggerLocalDataInvalidation(topic);

  const target =
    typeof window !== 'undefined'
      ? window
      : typeof globalThis !== 'undefined'
      ? globalThis
      : null;

  if (!target) return;

  try {
    if (
      'BroadcastChannel' in target &&
      typeof target.BroadcastChannel === 'function'
    ) {
      const channel = new target.BroadcastChannel(PARADISE_SYNC_CHANNEL);
      channel.postMessage({
        topic,
        timestamp: Date.now(),
        data,
      } as ParadiseSyncEvent);
      channel.close();
    }
  } catch {
    // Graceful fallback if BroadcastChannel is blocked
  }
}
