'use client';

import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { DEFAULT_NODE_ID_SUFFIX, NODE_ID_SEPARATOR, PLACEHOLDER_EMAIL } from '../constants';
import { formatLots } from '../format';
import { Tier, type TreeNode } from '../types';
import { getMemberBadgeStyle } from './tier-styles';

interface DescendantMembersListProps {
  members: TreeNode[];
  counts: { f1: number; f2: number };
  activeNodeId: string;
  onSelectNode?: (id: string | undefined, label: string | undefined) => void;
}

function nodeIdSuffix(id: string): string {
  return id.split(NODE_ID_SEPARATOR)[1] || DEFAULT_NODE_ID_SUFFIX;
}

export function DescendantMembersList({
  members,
  counts,
  activeNodeId,
  onSelectNode
}: DescendantMembersListProps) {
  const t = useTranslations('exchange.leftMetrics');

  const countParts = [
    counts.f1 > 0 && `${counts.f1} ${Tier.F1}`,
    counts.f2 > 0 && `${counts.f2} ${Tier.F2}`
  ].filter(Boolean);

  const handleSelect = (member: TreeNode): void => {
    const labelKey = member.id.startsWith(Tier.F1) ? 'agentF1' : 'traderF2';
    onSelectNode?.(member.id, t(labelKey, { id: nodeIdSuffix(member.id) }));
  };

  return (
    <div className='mt-6 space-y-3 relative z-10 animate-in fade-in slide-in-from-top-1.5 duration-200'>
      <div className='flex items-center justify-between px-0.5'>
        <span className='text-[10px] text-muted-foreground/60 uppercase font-black tracking-wider block'>
          {t('descendantMembersLabel')}
        </span>
        <span className='text-[13px] text-primary font-black font-sans bg-primary/10 px-2 py-0.5 rounded border border-primary/25 shadow-sm leading-none shrink-0'>
          {countParts.join(' • ')}
        </span>
      </div>

      <div className='space-y-1.5 max-h-[220px] overflow-y-auto pr-1 scroll-smooth custom-scrollbar'>
        {members.map((member) => {
          const name = member.label || member.email || member.id;
          const badge = getMemberBadgeStyle(member.type);
          const isSelected = activeNodeId === member.id;

          return (
            <button
              type='button'
              key={member.id}
              onClick={() => handleSelect(member)}
              className={cn(
                'w-full text-left flex items-center justify-between p-2.5 rounded-xl border text-xs transition-all duration-200 cursor-pointer select-none',
                isSelected
                  ? 'bg-primary/10 border-primary/40 shadow-sm text-foreground ring-1 ring-primary/20'
                  : 'bg-muted/10 border-border/30 hover:bg-muted/20 hover:border-border/50 text-muted-foreground hover:text-foreground'
              )}
            >
              <div className='flex items-center gap-2.5 min-w-0'>
                <div
                  className={cn(
                    'size-7.5 rounded-lg font-black text-[10px] flex items-center justify-center shrink-0 shadow-sm',
                    badge.avatar
                  )}
                >
                  {name.charAt(0)}
                </div>
                <div className='flex flex-col min-w-0'>
                  <span
                    className={cn(
                      'font-bold truncate text-[11px] leading-tight',
                      isSelected && 'text-foreground font-black'
                    )}
                  >
                    {name}
                  </span>
                  <span className='text-[9px] text-muted-foreground/60 font-mono leading-none mt-0.5'>
                    {member.email || PLACEHOLDER_EMAIL}
                  </span>
                </div>
              </div>

              <div className='flex flex-col items-end shrink-0 pl-2'>
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded text-[8px] font-black tracking-wider uppercase leading-none',
                    badge.chip
                  )}
                >
                  {member.type}
                </span>
                <span className='text-[10px] font-bold font-mono text-foreground mt-1 leading-none'>
                  {formatLots(member.volume)} {t('volumeUnit')}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
