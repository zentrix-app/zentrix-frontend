const FLASH_TOAST_KEY = 'zentrix_flash_toast';

export interface FlashToastMessage {
  title: string;
  description?: string;
}

/** Keeps a success message for the next page load, because a reload removes visible toasts. */
export function saveFlashToast(message: FlashToastMessage): void {
  sessionStorage.setItem(FLASH_TOAST_KEY, JSON.stringify(message));
}

/** Returns the kept message once. */
export function takeFlashToast(): FlashToastMessage | null {
  const saved = sessionStorage.getItem(FLASH_TOAST_KEY);
  if (!saved) return null;
  sessionStorage.removeItem(FLASH_TOAST_KEY);
  return JSON.parse(saved) as FlashToastMessage;
}
