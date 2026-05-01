'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';

interface ExpiryCountdownProps {
  expiryDate: string;
}

export function ExpiryCountdown({ expiryDate }: ExpiryCountdownProps) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calculate = () => {
      const now = new Date().getTime();
      const expiry = new Date(expiryDate).getTime();
      const diff = expiry - now;

      if (diff <= 0) {
        setTimeLeft('Expired');
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      setTimeLeft(`${days}d ${hours}h ${mins}m`);
    };

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [expiryDate]);

  const expiry = new Date(expiryDate).getTime();
  const now = new Date().getTime();
  const diff = expiry - now;

  let variant: 'default' | 'secondary' | 'outline' | 'destructive' = 'secondary';
  if (diff <= 0) variant = 'destructive';
  else if (diff < 24 * 60 * 60 * 1000) variant = 'destructive';
  else if (diff < 7 * 24 * 60 * 60 * 1000) variant = 'secondary';

  return <Badge variant={variant}>{timeLeft}</Badge>;
}