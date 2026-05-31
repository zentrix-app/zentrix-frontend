'use client';

import { useExchanges } from '../hooks/use-exchange-manager';
import { ExchangeCards } from './exchange-cards';

interface ExchangeSelectorProps {
  selectedExchangeId: string | null;
  onSelectExchange: (id: string) => void;
  tier: string;
}

export function ExchangeSelector({
  selectedExchangeId,
  onSelectExchange,
  tier
}: ExchangeSelectorProps) {
  const { isLoading, data } = useExchanges();
  const exchangesCards = data?.exchangesCards;

  return (
    <div className='space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300'>
      <div className='flex items-center justify-between'>
        <h3 className='text-lg font-black tracking-tight text-foreground'>
          Chọn sàn giao dịch của bạn
        </h3>
      </div>

      <ExchangeCards
        exchanges={exchangesCards}
        onSelect={onSelectExchange}
        selectedId={selectedExchangeId || undefined}
        tier={tier}
        isLoading={isLoading}
      />
    </div>
  );
}
