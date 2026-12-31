import {
  RecipientRole,
  ShareState,
  TradeScope,
  ZeroReason,
  type TradeRecipient,
  type TradeView
} from './types';

/** The viewer's own row; absent when the trade paid them nothing. */
export function findSelf(recipients: TradeRecipient[]): TradeRecipient | undefined {
  return recipients.find((recipient) => recipient.role === RecipientRole.SELF);
}

/** The viewer's money of a trade; an older backend sends it only inside the scope fields. */
export function ownShareOf(trade: TradeView): { amount: number; recalled: number; net: number } {
  if (trade.mine) return trade.mine;
  const { amount, recalled } =
    trade.scope === TradeScope.OWN
      ? { amount: trade.rebate, recalled: trade.rebateClawback }
      : fromRecipient(findSelf(trade.recipients));
  return { amount, recalled, net: amount - recalled };
}

/** Held money waits for the broker's payment, so no label may call it received. */
export const isHeld = ({ mine }: TradeView): boolean => mine?.state === ShareState.HELD;

// What an F2 may be told; anything about rates is between his uplines
const OWN_SCOPE_REASONS: ReadonlySet<ZeroReason> = new Set([
  ZeroReason.NOT_LINKED,
  ZeroReason.NO_REBATE
]);

/** Why the trade paid the viewer nothing; undefined when it did, or while it waits for its split. */
export function zeroReasonOf({ mine, scope }: TradeView): ZeroReason | undefined {
  const reason = mine?.zeroReason;
  if (!reason || reason === ZeroReason.WAITING) return undefined;
  return scope === TradeScope.OWN && !OWN_SCOPE_REASONS.has(reason) ? ZeroReason.NO_REBATE : reason;
}

const fromRecipient = (self?: TradeRecipient) => ({
  amount: self?.original ?? 0,
  recalled: self?.clawback ?? 0
});
