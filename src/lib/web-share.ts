export interface ShareOptions {
  title?: string;
  text?: string;
  url?: string;
}

export interface ShareResult {
  shared: boolean;
  method: 'native' | 'clipboard';
}

/**
 * Checks whether the native Web Share API is available in the current browser/OS.
 */
export function isWebShareSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

/**
 * Invokes the native OS share sheet (Telegram, Zalo, WhatsApp, Messages, etc.).
 * Automatically falls back to clipboard copy if Web Share is not supported.
 */
export async function shareContent(data: ShareOptions): Promise<ShareResult> {
  if (isWebShareSupported()) {
    try {
      await navigator.share({
        title: data.title,
        text: data.text,
        url: data.url
      });
      return { shared: true, method: 'native' };
    } catch (err: unknown) {
      // User dismissed/cancelled the native share sheet
      if (err instanceof Error && err.name === 'AbortError') {
        return { shared: false, method: 'native' };
      }
    }
  }

  // Fallback to clipboard
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    const textToCopy = [data.title, data.text, data.url].filter(Boolean).join('\n');
    try {
      await navigator.clipboard.writeText(textToCopy);
      return { shared: true, method: 'clipboard' };
    } catch {
      // Blocked by the browser; reported as not shared below
    }
  }

  return { shared: false, method: 'clipboard' };
}
