import { describe, expect, it, beforeEach } from 'bun:test';
import { shareContent, isWebShareSupported, type ShareOptions } from '@/lib/web-share';

describe('Web Share API Helper', () => {
  let sharedPayload: ShareOptions | null = null;
  let copiedText: string = '';

  beforeEach(() => {
    sharedPayload = null;
    copiedText = '';

    Object.defineProperty(globalThis, 'navigator', {
      value: {
        share: async (data: ShareOptions) => {
          sharedPayload = data;
        },
        clipboard: {
          writeText: async (text: string) => {
            copiedText = text;
          }
        }
      },
      writable: true,
      configurable: true
    });
  });

  it('detects Web Share support when navigator.share is defined', () => {
    expect(isWebShareSupported()).toBe(true);
  });

  it('shares content via native share when available', async () => {
    const result = await shareContent({
      title: 'Zentrix Invite',
      text: 'Join Zentrix',
      url: 'https://zentrix.app/ref'
    });

    expect(result.method).toBe('native');
    expect(result.shared).toBe(true);
    expect(sharedPayload).toEqual({
      title: 'Zentrix Invite',
      text: 'Join Zentrix',
      url: 'https://zentrix.app/ref'
    });
  });

  it('handles user cancellation (AbortError) gracefully without failing', async () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        share: async () => {
          const err = new Error('User cancelled');
          err.name = 'AbortError';
          throw err;
        }
      },
      writable: true,
      configurable: true
    });

    const result = await shareContent({
      title: 'Zentrix Invite'
    });

    expect(result.method).toBe('native');
    expect(result.shared).toBe(false);
  });

  it('falls back to clipboard when navigator.share is not supported', async () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        clipboard: {
          writeText: async (text: string) => {
            copiedText = text;
          }
        }
      },
      writable: true,
      configurable: true
    });

    expect(isWebShareSupported()).toBe(false);

    const result = await shareContent({
      title: 'Zentrix Title',
      text: 'Zentrix Text',
      url: 'https://zentrix.app'
    });

    expect(result.method).toBe('clipboard');
    expect(result.shared).toBe(true);
    expect(copiedText).toContain('Zentrix Title');
    expect(copiedText).toContain('https://zentrix.app');
  });

  it('reports a blocked clipboard as not shared instead of throwing', async () => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        clipboard: {
          writeText: async () => {
            throw new DOMException('Blocked', 'NotAllowedError');
          }
        }
      },
      writable: true,
      configurable: true
    });

    expect(await shareContent({ title: 'Zentrix' })).toEqual({
      shared: false,
      method: 'clipboard'
    });
  });
});
