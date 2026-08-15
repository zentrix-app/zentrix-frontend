'use client';

import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import {
  IconChevronDown,
  IconChevronUp,
  IconCrown,
  IconUserCheck,
  IconUsers
} from '@tabler/icons-react';
import { cn } from '@/lib/utils';

export interface CustomTreeNodeData {
  tier: 'F0' | 'F1' | 'F2';
  label: string;
  volume: number;
  isF0Root?: boolean;
  isExpanded?: boolean;
  hasChildren?: boolean;
  onToggleExpand?: (id: string) => void;
  hasSelection?: boolean;
  isSelected?: boolean;
}

const tierConfig = {
  F0: {
    badge: 'TỔNG ĐẠI LÝ F0',
    badgeColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    borderColor: 'border-amber-500/40 hover:border-amber-400/80 shadow-amber-500/10',
    gradient: 'bg-gradient-to-b from-amber-950/40 via-card/90 to-card/95',
    icon: IconCrown,
    iconColor: 'text-amber-400'
  },
  F1: {
    badge: 'ĐẠI LÝ F1',
    badgeColor: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
    borderColor: 'border-indigo-500/35 hover:border-indigo-400/80 shadow-indigo-500/10',
    gradient: 'bg-gradient-to-b from-indigo-950/30 via-card/90 to-card/95',
    icon: IconUsers,
    iconColor: 'text-indigo-400'
  },
  F2: {
    badge: 'TRADER F2',
    badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    borderColor: 'border-emerald-500/30 hover:border-emerald-400/70 shadow-emerald-500/10',
    gradient: 'bg-gradient-to-b from-emerald-950/20 via-card/90 to-card/95',
    icon: IconUserCheck,
    iconColor: 'text-emerald-400'
  }
};

export const CustomTreeNode = memo(function CustomTreeNode({
  id,
  data,
  selected
}: NodeProps<CustomTreeNodeData>) {
  const {
    tier,
    label,
    volume,
    isF0Root,
    isExpanded,
    hasChildren,
    onToggleExpand,
    hasSelection,
    isSelected
  } = data;

  const config = tierConfig[tier] || tierConfig.F1;
  const IconComponent = config.icon;

  const formattedVolume = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1
  }).format(volume);

  const activeSelected = selected || isSelected;

  return (
    <div
      className={cn(
        'relative rounded-2xl border backdrop-blur-xl transition-all duration-300 select-none p-3 shadow-xl group',
        config.gradient,
        config.borderColor,
        activeSelected
          ? 'ring-2 ring-primary border-primary shadow-2xl shadow-primary/30 scale-105 z-20'
          : hasSelection
            ? 'opacity-50 hover:opacity-100 hover:scale-[1.02]'
            : 'opacity-100 hover:scale-[1.02]'
      )}
      style={{ width: tier === 'F0' ? 160 : tier === 'F1' ? 145 : 120 }}
    >
      {/* Target handle for incoming top connection */}
      <Handle
        type='target'
        position={Position.Top}
        className='!size-2 !bg-primary/60 !border-2 !border-background transition-colors'
      />

      {/* Header Badge */}
      <div className='flex items-center mb-1.5'>
        <div
          className={cn(
            'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[8px] font-black uppercase tracking-widest leading-none',
            config.badgeColor
          )}
        >
          <IconComponent className={cn('size-2.5', config.iconColor)} />
          <span>{isF0Root && tier === 'F1' ? 'ĐẠI LÝ F1 (BẠN)' : config.badge}</span>
        </div>
      </div>

      {/* Node Main Title */}
      <div className='text-xs font-extrabold text-foreground truncate tracking-tight mb-1 title-text'>
        {label}
      </div>

      {/* Volume Metric Display */}
      <div className='flex items-baseline justify-between pt-1 border-t border-border/40 text-muted-foreground'>
        <span className='text-[8px] font-black uppercase tracking-widest text-muted-foreground/70'>
          VOL:
        </span>
        <span className='text-[11px] font-black font-mono text-foreground tracking-tight'>
          ${formattedVolume}
        </span>
      </div>

      {/* Interactive Expand / Collapse Action for F1 Nodes */}
      {tier === 'F1' && hasChildren && onToggleExpand && (
        <button
          type='button'
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand(id);
          }}
          className={cn(
            'w-full mt-2 py-1 px-1.5 rounded-lg border text-[8px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer active:scale-95 focus:outline-none focus:ring-1 focus:ring-indigo-400/50',
            isExpanded
              ? 'bg-indigo-500/25 border-indigo-500/50 text-indigo-200 hover:bg-indigo-500/35 shadow-sm shadow-indigo-500/20'
              : 'bg-card/70 border-border/60 text-muted-foreground hover:text-foreground hover:bg-card/90'
          )}
        >
          {isExpanded ? (
            <>
              <IconChevronUp className='size-2.5 text-indigo-300 transition-transform duration-200' />
              <span>Thu gọn F2</span>
            </>
          ) : (
            <>
              <IconChevronDown className='size-2.5 text-indigo-400 transition-transform duration-200' />
              <span>Hiện F2</span>
            </>
          )}
        </button>
      )}

      {/* Source handle for outgoing bottom connection */}
      <Handle
        type='source'
        position={Position.Bottom}
        className='!size-2 !bg-primary/60 !border-2 !border-background transition-colors'
      />
    </div>
  );
});
