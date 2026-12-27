import { shareOf } from './format';
import { toMetric } from './mappers';
import type { FlowDto } from './schema';
import { NetworkRole, type MoneyFlow } from './types';

/** Every rate form previews this same amount paid by the broker. */
export const PREVIEW_BASE = 100;

export interface PreviewSplit {
  master: number;
  branch: number;
  agent: number;
  trader: number;
}

// `|| 0` also turns -0 into 0
const toCents = (value: number): number => Math.round(value * 100) / 100 || 0;

/** R1 is a share of the broker's payment, R2 a share of what the branch receives. */
export function splitPreview(r1: number, r2: number): PreviewSplit {
  const branch = shareOf(PREVIEW_BASE, r1);
  const trader = shareOf(branch, r2);
  return {
    master: toCents(PREVIEW_BASE - branch),
    branch,
    agent: toCents(branch - trader),
    trader
  };
}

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
