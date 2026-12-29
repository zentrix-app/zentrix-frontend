import { RecipientRole, TradeScope, type TradeRecipient, type TradeView } from './types';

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

const fromRecipient = (self?: TradeRecipient) => ({
  amount: self?.original ?? 0,
  recalled: self?.clawback ?? 0
});
