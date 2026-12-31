'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { takeFlashToast } from '@/lib/flash-toast';

/** Shows the message saved before a reload. Render it after the Toaster, which must listen first. */
export function FlashToast() {
  React.useEffect(() => {
    const message = takeFlashToast();
    if (message) toast.success(message.title, { description: message.description });
  }, []);

  return null;
}
