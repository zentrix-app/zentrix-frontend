import { toMetric } from './mappers';
import type { FlowDto } from './schema';
import { NetworkRole, type MoneyFlow } from './types';

// `|| 0` also turns -0 into 0
export const toCents = (value: number): number => Math.round(value * 100) / 100 || 0;

/** Splits `sum` like a : b in whole cents; the larger part takes the rounding difference. */
function fitCents(sum: number, a: number, b: number): [number, number] {
  if (Math.abs(a) >= Math.abs(b)) return [toCents(sum - toCents(b)), toCents(b)];
  return [toCents(a), toCents(sum - toCents(a))];
}

/**
 * Null unless every amount is there. Rounds to cents so that the parts on screen still add up;
 * the viewer's own amount is never the one adjusted.
 */
export function mapFlow(dto: FlowDto, viewer: 'F0' | NetworkRole.F1): MoneyFlow | null {
  if (!dto) return null;
  const trades = toMetric(dto.trades);
  const lots = toMetric(dto.lots);
  const total = toMetric(dto.total);
  const branch = toMetric(dto.branch);
  const agent = toMetric(dto.agent);
  const trader = toMetric(dto.trader);
  const mine = toMetric(dto.mine);
  if (
    trades === null ||
    lots === null ||
    total === null ||
    branch === null ||
    agent === null ||
    trader === null ||
    mine === null
  ) {
    return null;
  }

  const own = toCents(mine);
  if (viewer === NetworkRole.F1) {
    const received = toCents(branch);
    return {
      trades,
      lots,
      total: toCents(total),
      branch: received,
      agent: own,
      trader: toCents(received - own),
      mine: own
    };
  }
  const paid = toCents(total);
  const rest = toCents(paid - own);
  const [agentPart, traderPart] = fitCents(rest, agent, trader);
  return {
    trades,
    lots,
    total: paid,
    branch: rest,
    agent: agentPart,
    trader: traderPart,
    mine: own
  };
}
