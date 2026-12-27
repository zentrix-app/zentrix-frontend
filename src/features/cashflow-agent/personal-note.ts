import { IDLE_TRADER_DAYS, MS_PER_DAY, NOTABLE_CHANGE_PERCENT } from './constants';
import { PersonalNoteKind } from './enums';
import type { TradeActivity } from './types';

interface PersonalNoteInput {
  // Null when the trades could not be read: nothing is said about them then
  activity: TradeActivity | null;
  momentumPct: number | null;
  now: number;
}

/** The one thing a trader should notice, or null when nothing stands out. */
export function resolvePersonalNote({
  activity,
  momentumPct,
  now
}: PersonalNoteInput): PersonalNoteKind | null {
  if (activity) {
    if (activity.latestAt === null) return PersonalNoteKind.NO_TRADES;
    const idleDays = (now - activity.latestAt.getTime()) / MS_PER_DAY;
    if (idleDays >= IDLE_TRADER_DAYS) return PersonalNoteKind.IDLE;
  }
  if (momentumPct === null || Math.abs(momentumPct) < NOTABLE_CHANGE_PERCENT) return null;
  return momentumPct > 0 ? PersonalNoteKind.UP : PersonalNoteKind.DOWN;
}
