import * as React from 'react';
import { Icons } from '@/components/icons';
import type { ZTone } from '@/components/zentrix/primitives';
import { formatDateTime } from '@/lib/format-date';
import { ShareState, type TradeView } from '../types';

export interface TimelineItem {
  key: string;
  tone: ZTone;
  icon: React.ReactNode;
  title: string;
  detail: string;
}

export type TimelineTranslator = (key: string) => string;

const ICON_PROPS = { size: 15 };

const time = (value: string): string => formatDateTime(value, false);

/** Whether the viewer's money already reached the wallet; unknown with an older backend. */
function buildWalletItem({ mine }: TradeView, t: TimelineTranslator): TimelineItem | null {
  if (mine?.releasedAt) {
    return {
      key: 'released',
      tone: 'up',
      icon: <Icons.zWallet {...ICON_PROPS} />,
      title: t('share.state.released'),
      detail: time(mine.releasedAt)
    };
  }
  if (mine?.state !== ShareState.HELD) return null;
  return {
    key: 'held',
    tone: 'warn',
    icon: <Icons.clock {...ICON_PROPS} />,
    title: t('share.state.held'),
    detail: t('timeline.heldDetail')
  };
}

export function buildTimelineItems(trade: TradeView, t: TimelineTranslator): TimelineItem[] {
  const { clawback, mine } = trade;
  const closed: TimelineItem = {
    key: 'closed',
    tone: 'up',
    icon: <Icons.zCheck {...ICON_PROPS} />,
    title: t('timeline.closedTitle'),
    detail: time(trade.closedAt)
  };
  const statement: TimelineItem = {
    key: 'statement',
    tone: 'pri',
    icon: <Icons.zLayers {...ICON_PROPS} />,
    title: t('timeline.statementTitle'),
    detail: time(trade.statementAt)
  };
  const recall: TimelineItem | null = clawback && {
    key: 'clawback',
    tone: 'down',
    icon: <Icons.zUndo {...ICON_PROPS} />,
    title: t('timeline.clawbackTitle'),
    detail: time(clawback.at)
  };
  const wallet = buildWalletItem(trade, t);
  const recalledAfterRelease = clawback && mine?.releasedAt && clawback.at > mine.releasedAt;
  return [
    closed,
    statement,
    ...(recalledAfterRelease ? [wallet, recall] : [recall, wallet])
  ].filter((item): item is TimelineItem => item !== null);
}
