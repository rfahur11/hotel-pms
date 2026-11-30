import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { broadcastParadiseSync, type ParadiseSyncEvent } from '@/lib/broadcast';

describe('BroadcastChannel Paradise Sync Helper', () => {
  let postMessageSpy: ReturnType<typeof vi.fn>;
  let closeSpy: ReturnType<typeof vi.fn>;
  const originalBroadcastChannel = globalThis.BroadcastChannel;

  beforeEach(() => {
    postMessageSpy = vi.fn();
    closeSpy = vi.fn();

    class MockBroadcastChannel {
      name: string;
      constructor(name: string) {
        this.name = name;
      }
      postMessage = postMessageSpy;
      close = closeSpy;
      onmessage = null;
    }

    // @ts-expect-error Mock BroadcastChannel for test environment
    globalThis.BroadcastChannel = MockBroadcastChannel;
  });

  afterEach(() => {
    globalThis.BroadcastChannel = originalBroadcastChannel;
  });

  it('broadcasts event with topic and timestamp on channel paradise-sync', () => {
    broadcastParadiseSync('rooms', { roomId: 101 });

    expect(postMessageSpy).toHaveBeenCalledTimes(1);
    const sentEvent = postMessageSpy.mock.calls[0][0] as ParadiseSyncEvent;
    expect(sentEvent.topic).toBe('rooms');
    expect(typeof sentEvent.timestamp).toBe('number');
    expect(sentEvent.data).toEqual({ roomId: 101 });
    expect(closeSpy).toHaveBeenCalledTimes(1);
  });

  it('fails gracefully without throwing if BroadcastChannel is unsupported', () => {
    // @ts-expect-error simulate unsupported
    delete globalThis.BroadcastChannel;

    expect(() => broadcastParadiseSync('settings')).not.toThrow();
  });
});
