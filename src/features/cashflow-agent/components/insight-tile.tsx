'use client';

import Link from 'next/link';

import { Icons, type Icon } from '@/components/icons';
import { ZButton, ZIconTile, ZPill, type ZTone } from '@/components/zentrix/primitives';
import { InsightSeverity } from '../enums';
import { AskAiButton } from './ask-ai-button';

const SEVERITY_CONFIG: Record<InsightSeverity, { tone: ZTone; icon: Icon }> = {
  [InsightSeverity.POSITIVE]: { tone: 'up', icon: Icons.trendingUp },
  [InsightSeverity.INFO]: { tone: 'info', icon: Icons.info },
  [InsightSeverity.WARNING]: { tone: 'warn', icon: Icons.warning },
  [InsightSeverity.CRITICAL]: { tone: 'down', icon: Icons.trendingDown }
};

interface InsightTileProps {
  severity: InsightSeverity;
  title: string;
  summary: string;
  metric?: string;
  recommendation?: string;
  href?: string;
  linkLabel: string;
  onAskAi: () => void;
}

/** One finding: what happened and what to do next. */
export function InsightTile({
  severity,
  title,
  summary,
  metric,
  recommendation,
  href,
  linkLabel,
  onAskAi
}: InsightTileProps) {
  const { tone, icon: SeverityIcon } = SEVERITY_CONFIG[severity];

  return (
    <div className='border-z-line-soft bg-z-sunken flex flex-col justify-between gap-3 rounded-2xl border p-4'>
      <div>
        <div className='flex items-center gap-3'>
          <ZIconTile tone={tone} size='sm'>
            <SeverityIcon size={15} />
          </ZIconTile>
          <h3 className='text-z-fg m-0 min-w-0 flex-1 text-[13.5px] font-semibold'>{title}</h3>
          {metric && (
            <ZPill tone={tone} className='num shrink-0'>
              {metric}
            </ZPill>
          )}
        </div>
        {/* Below the header, so a long metric does not squeeze the text; aligned with the title */}
        <p className='text-z-muted m-0 mt-1.5 text-[12.5px] leading-relaxed text-pretty min-[701px]:pl-11'>
          {summary}
        </p>
      </div>

      <div className='flex flex-wrap items-center justify-between gap-2'>
        {recommendation && (
          <div className='text-z-fg min-w-0 text-[12.5px] font-medium'>{recommendation}</div>
        )}
        <div className='ml-auto flex items-center gap-2'>
          <AskAiButton topic={title} onClick={onAskAi} />
          {href && (
            <ZButton asChild variant='default' size='sm'>
              <Link href={href} aria-label={`${linkLabel}: ${title}`}>
                {linkLabel}
                <Icons.zChevronRight size={13} />
              </Link>
            </ZButton>
          )}
        </div>
      </div>
    </div>
  );
}
