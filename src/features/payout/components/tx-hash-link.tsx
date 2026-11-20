'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface TxHashLinkProps {
  hash?: string;
  chain?: 'ethereum' | 'bsc' | 'arbitrum' | 'polygon';
  className?: string;
}

const CHAIN_EXPLORER_MAP: Record<
  'ethereum' | 'bsc' | 'arbitrum' | 'polygon',
  (hash: string) => string
> = {
  ethereum: (txHash) => `https://etherscan.io/tx/${txHash}`,
  arbitrum: (txHash) => `https://arbiscan.io/tx/${txHash}`,
  polygon: (txHash) => `https://polygonscan.com/tx/${txHash}`,
  bsc: (txHash) => `https://bscscan.com/tx/${txHash}`
};

export function TxHashLink({ hash, chain = 'bsc', className }: TxHashLinkProps) {
  const t = useTranslations('wallet.txHash');

  if (!hash) {
    return <span className='text-xs text-muted-foreground'>N/A</span>;
  }

  const truncated = `${hash.slice(0, 6)}...${hash.slice(-4)}`;
  const getExplorerUrl = (txHash: string) =>
    (CHAIN_EXPLORER_MAP[chain] ?? CHAIN_EXPLORER_MAP.bsc)(txHash);

  const handleCopy = () => {
    navigator.clipboard.writeText(hash);
    toast.success(t('copySuccess'));
  };

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 bg-muted/20 border border-border/40 px-3 py-1 rounded-xl hover:border-border/70 hover:bg-muted/30 transition-all text-xs shrink-0 shadow-sm',
        className
      )}
    >
      <span className='font-mono text-muted-foreground font-semibold'>
        Hash: <span className='text-foreground font-bold'>{truncated}</span>
      </span>

      {/* Copy Button */}
      <button
        type='button'
        onClick={handleCopy}
        title={t('copyTitle')}
        className='p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded transition-all shrink-0'
      >
        <Icons.copy className='size-3.5' />
      </button>

      {/* Explorer Link */}
      <a
        href={getExplorerUrl(hash)}
        target='_blank'
        rel='noopener noreferrer'
        title={t('explorerTitle', { chain: chain.toUpperCase() })}
        className='p-0.5 text-blue-400 hover:text-blue-300 hover:bg-muted rounded transition-all shrink-0'
      >
        <Icons.externalLink className='size-3.5' />
      </a>
    </div>
  );
}
