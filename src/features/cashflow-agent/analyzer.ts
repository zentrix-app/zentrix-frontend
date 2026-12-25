import { PersonaTierEnum, type PersonaTier } from '@/lib/view-persona';
import {
  CashflowDataSource,
  CashflowHealthStatus,
  ChatIntent,
  ChatMessageRole,
  ChatTone
} from './enums';
import type { CashflowBriefing, CashflowChatMessage, DownlineCashflowNode } from './types';

const INTENT_PATTERNS: ReadonlyArray<[RegExp, ChatIntent]> = [
  [/clawback|thu hồi|trừ phí|toxic|lỗ|bị trừ/i, ChatIntent.CLAWBACK_AUDIT],
  [/top|cao nhất|mạnh nhất|đóng góp|best|leader|rank|nhiều nhất/i, ChatIntent.TOP_CONTRIBUTORS],
  [
    /rủi ro|cảnh báo|âm|sụt|giảm|risk|alert|negative|idle|ngủ|yếu|churn/i,
    ChatIntent.RISK_AND_ALERTS
  ],
  [
    /rút|ví|thanh khoản|chờ|payout|withdraw|balance|available|khả dụng|đối soát|held|settlement/i,
    ChatIntent.WITHDRAWAL_LIQUIDITY
  ],
  [/hiệu suất|tỷ lệ|r1|r2|efficiency|lot|commission|hoa hồng/i, ChatIntent.COMMISSION_EFFICIENCY]
];

const HEALTH_TONE_MAP: Record<CashflowHealthStatus, ChatTone> = {
  [CashflowHealthStatus.HEALTHY]: ChatTone.UP,
  [CashflowHealthStatus.WATCH]: ChatTone.WARN,
  [CashflowHealthStatus.CRITICAL]: ChatTone.DOWN
};

function fmtUsd(amount: number, currency: string): string {
  return `${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

// Commission counts when it is earned; the held part is not received or withdrawable yet
function heldNote({ heldBalance, currency }: CashflowBriefing['summary'], isEn: boolean): string {
  if (heldBalance <= 0) return '';
  const amount = fmtUsd(heldBalance, currency);
  return isEn
    ? ` ${amount} is awaiting settlement and cannot be withdrawn until the broker pays.`
    : ` ${amount} đang chờ đối soát, sàn thanh toán xong mới rút được.`;
}

// The commission of an F0's downline belongs to the agent and all traders, never to one person
function downlineText(tier: PersonaTier, isEn: boolean) {
  const isBranch = tier === PersonaTierEnum.F0;
  if (!isBranch) {
    return {
      title: (name: string) => `Trader ${name}`,
      unit: 'Trader',
      sharedBy: '',
      commission: isEn ? 'Commission' : 'Hoa hồng'
    };
  }
  return {
    title: (name: string) => (isEn ? `${name}'s branch` : `Nhánh ${name}`),
    unit: isEn ? 'Branch' : 'Nhánh',
    sharedBy: isEn ? ' for the agent and traders together' : ' cho đại lý và trader',
    commission: isEn ? 'Branch commission' : 'Hoa hồng của nhánh'
  };
}

function findMatchedBranch(
  message: string,
  branches: DownlineCashflowNode[]
): DownlineCashflowNode | undefined {
  const normalized = message.trim().toLowerCase();
  if (!normalized) return undefined;
  return branches.find(
    (b) =>
      b.name.toLowerCase().includes(normalized) ||
      (b.code && normalized.includes(b.code.toLowerCase())) ||
      normalized.includes(b.name.toLowerCase())
  );
}

function detectIntent(message: string, branches: DownlineCashflowNode[]): ChatIntent {
  if (findMatchedBranch(message, branches)) return ChatIntent.BRANCH_DRILLDOWN;
  for (const [pattern, intent] of INTENT_PATTERNS) {
    if (pattern.test(message)) return intent;
  }
  return ChatIntent.SUMMARY;
}

type ReplyBuilder = (
  briefing: CashflowBriefing,
  message: string,
  isEnglish: boolean
) => Omit<CashflowChatMessage, 'id' | 'role' | 'createdAt' | 'source'>;

const REPLY_BUILDERS: Record<ChatIntent, ReplyBuilder> = {
  [ChatIntent.CLAWBACK_AUDIT]: (briefing, _msg, isEn) => {
    const { clawback, summary } = briefing;
    if (clawback.totalLossUsd <= 0) {
      return {
        content: isEn
          ? 'No clawbacks were detected across your tracked trades in this window.'
          : 'Không ghi nhận khoản khấu trừ hoàn phí (clawback) nào trong tập lệnh được phân tích.',
        highlights: [
          {
            label: isEn ? 'Clawback Rate' : 'Tỷ lệ Clawback',
            value: '0%',
            tone: ChatTone.UP
          }
        ]
      };
    }

    const topSym = clawback.bySymbol[0];
    return {
      content: isEn
        ? `Clawbacks eroded ${fmtUsd(clawback.totalLossUsd, summary.currency)} (${clawback.ratePercent}% of the amount before clawbacks) across ${clawback.affectedTradesCount} trade(s).${topSym ? ` ${topSym.symbol} is the top source (-${fmtUsd(topSym.clawbackUsd, summary.currency)}).` : ''}`
        : `Tổng thất thoát do clawback là ${fmtUsd(clawback.totalLossUsd, summary.currency)} (chiếm ${clawback.ratePercent}% hoa hồng trước thu hồi) trên ${clawback.affectedTradesCount} lệnh.${topSym ? ` Cặp ${topSym.symbol} gây rò rỉ nhiều nhất (-${fmtUsd(topSym.clawbackUsd, summary.currency)}).` : ''}`,
      highlights: [
        {
          label: isEn ? 'Clawback Loss' : 'Thất thoát Clawback',
          value: `-${fmtUsd(clawback.totalLossUsd, summary.currency)}`,
          tone: ChatTone.DOWN
        },
        {
          label: isEn ? 'Erosion Rate' : 'Tỷ lệ ăn mòn',
          value: `${clawback.ratePercent}%`,
          tone: clawback.ratePercent >= 10 ? ChatTone.WARN : ChatTone.INFO
        }
      ],
      table:
        clawback.bySymbol.length > 0
          ? {
              title: isEn ? 'Clawback by Symbol' : 'Clawback theo cặp tiền',
              columns: isEn ? ['Symbol', 'Trades', 'Clawback'] : ['Cặp tiền', 'Số lệnh', 'Bị trừ'],
              rows: clawback.bySymbol.map((item) => ({
                cells: [
                  item.symbol,
                  String(item.clawbackCount),
                  `-${fmtUsd(item.clawbackUsd, summary.currency)}`
                ],
                tone: ChatTone.DOWN
              }))
            }
          : undefined
    };
  },

  [ChatIntent.TOP_CONTRIBUTORS]: (briefing, _msg, isEn) => {
    const { branches, summary } = briefing;
    if (branches.length === 0) {
      return {
        content: isEn
          ? 'No active downline branches with recorded volume or commission were found yet.'
          : 'Hiện chưa ghi nhận nhánh tuyến dưới nào phát sinh volume hoặc hoa hồng trong hệ thống.',
        highlights: [
          {
            label: isEn ? 'Commission' : 'Hoa hồng',
            value: fmtUsd(summary.totalCommission, summary.currency),
            tone: ChatTone.NEU
          }
        ]
      };
    }
    const top = branches.slice(0, 5);
    const text = downlineText(briefing.tier, isEn);
    return {
      content: isEn
        ? `Top contributor: ${text.title(top[0].name)}, accounting for ${top[0].sharePercent}% of tracked downline flow (${fmtUsd(top[0].commissionUsd, summary.currency)}${text.sharedBy}).`
        : `Dẫn đầu hiện tại: ${text.title(top[0].name)}, chiếm ${top[0].sharePercent}% tổng dòng hoa hồng tuyến dưới (${fmtUsd(top[0].commissionUsd, summary.currency)}${text.sharedBy}).`,
      highlights: [
        {
          label: text.title(top[0].name),
          value: `${top[0].sharePercent}%`,
          tone: ChatTone.PRI
        },
        {
          label: isEn ? 'Active' : 'Đang hoạt động',
          value: `${summary.activeBranchesCount}/${branches.length}`,
          tone: ChatTone.INFO
        }
      ],
      table: {
        title: isEn ? 'Top Downline Contributors' : 'Bảng xếp hạng dòng tiền tuyến dưới',
        columns: isEn
          ? [text.unit, 'Volume (Lots)', text.commission, 'Share']
          : [text.unit, 'Volume (Lot)', text.commission, 'Tỷ trọng'],
        rows: top.map((b) => ({
          cells: [
            b.name,
            b.volumeLots.toFixed(2),
            fmtUsd(b.commissionUsd, summary.currency),
            `${b.sharePercent}%`
          ],
          tone: HEALTH_TONE_MAP[b.health]
        }))
      }
    };
  },

  [ChatIntent.RISK_AND_ALERTS]: (briefing, _msg, isEn) => {
    const { summary, branches, churnSignals } = briefing;
    const idle = branches.filter((b) => b.volumeLots <= 0 && b.commissionUsd <= 0);
    const hasNeg = summary.availableBalance < 0;
    const topConcentration = branches[0]?.sharePercent ?? 0;

    return {
      content: isEn
        ? `Health score is ${briefing.healthScore}/100. ${hasNeg ? 'Critical: available balance is negative due to clawbacks.' : 'No negative balance detected.'} ${churnSignals.length} churn/decay signal(s) and ${idle.length} idle branch(es) tracked.`
        : `Điểm sức khỏe dòng tiền hiện tại là ${briefing.healthScore}/100. ${hasNeg ? 'Cảnh báo nghiêm trọng: số dư khả dụng đang âm.' : 'Số dư khả dụng đang an toàn.'} Phát hiện ${churnSignals.length} tín hiệu sụt giảm/chờ gán và ${idle.length} tuyến chưa phát sinh giao dịch.`,
      highlights: [
        {
          label: isEn ? 'Health Score' : 'Điểm sức khỏe',
          value: `${briefing.healthScore}/100`,
          tone: HEALTH_TONE_MAP[briefing.healthStatus]
        },
        {
          label: isEn ? 'Top Share' : 'Tập trung lớn nhất',
          value: `${topConcentration}%`,
          tone: topConcentration >= 65 ? ChatTone.WARN : ChatTone.UP
        },
        {
          label: isEn ? 'Churn Signals' : 'Tín hiệu sụt giảm',
          value: String(churnSignals.length),
          tone: churnSignals.length > 0 ? ChatTone.WARN : ChatTone.UP
        }
      ]
    };
  },

  [ChatIntent.WITHDRAWAL_LIQUIDITY]: (briefing, _msg, isEn) => {
    const { summary } = briefing;
    return {
      content:
        (isEn
          ? `Available balance is ${fmtUsd(summary.availableBalance, summary.currency)}, with ${fmtUsd(summary.pendingPayout, summary.currency)} pending payout and ${fmtUsd(summary.withdrawnTotal, summary.currency)} withdrawn historically.`
          : `Số dư khả dụng hiện là ${fmtUsd(summary.availableBalance, summary.currency)}, đang có ${fmtUsd(summary.pendingPayout, summary.currency)} chờ giải ngân và tổng đã rút ${fmtUsd(summary.withdrawnTotal, summary.currency)}.`) +
        heldNote(summary, isEn),
      highlights: [
        {
          label: isEn ? 'Available' : 'Khả dụng',
          value: fmtUsd(summary.availableBalance, summary.currency),
          tone: summary.availableBalance >= 0 ? ChatTone.UP : ChatTone.DOWN
        },
        {
          label: isEn ? 'Awaiting settlement' : 'Chờ đối soát',
          value: fmtUsd(summary.heldBalance, summary.currency),
          tone: summary.heldBalance > 0 ? ChatTone.WARN : ChatTone.NEU
        },
        {
          label: isEn ? 'Pending' : 'Đang chờ rút',
          value: fmtUsd(summary.pendingPayout, summary.currency),
          tone: summary.pendingPayout > 0 ? ChatTone.WARN : ChatTone.NEU
        },
        {
          label: isEn ? 'Withdrawn' : 'Đã rút',
          value: fmtUsd(summary.withdrawnTotal, summary.currency),
          tone: ChatTone.INFO
        }
      ]
    };
  },

  // No per-lot yield: live commission and volume cover different windows
  [ChatIntent.COMMISSION_EFFICIENCY]: (briefing, _msg, isEn) => {
    const { summary } = briefing;
    const days = summary.commissionDays;
    const window = isEn ? ` over the last ${days} days` : ` trong ${days} ngày gần nhất`;
    const when = days === undefined ? '' : window;
    const commission = fmtUsd(summary.totalCommission, summary.currency);
    const projected = fmtUsd(summary.projected30dUsd, summary.currency);
    return {
      content:
        (isEn
          ? `Your commission${when} is ${commission}, a 30-day projected run-rate of ${projected}.`
          : `Hoa hồng của bạn${when} là ${commission}, dự phóng 30 ngày khoảng ${projected}.`) +
        heldNote(summary, isEn),
      highlights: [
        { label: isEn ? 'Commission' : 'Hoa hồng', value: commission, tone: ChatTone.PRI },
        {
          label: isEn ? '30D Run-Rate' : 'Dự phóng 30 ngày',
          value: projected,
          tone: ChatTone.INFO
        }
      ]
    };
  },

  [ChatIntent.BRANCH_DRILLDOWN]: (briefing, message, isEn) => {
    const matched = findMatchedBranch(message, briefing.branches);
    if (!matched) return REPLY_BUILDERS[ChatIntent.SUMMARY](briefing, message, isEn);
    const text = downlineText(briefing.tier, isEn);
    return {
      content: isEn
        ? `${text.title(matched.name)} (${matched.code}) earned ${fmtUsd(matched.commissionUsd, briefing.summary.currency)} commission${text.sharedBy}, from ${matched.volumeLots.toFixed(2)} lots (${matched.sharePercent}% share)${matched.r1Rate !== null ? ` at ${matched.r1Rate}% R1 deal` : ''}.`
        : `${text.title(matched.name)} (${matched.code}) ghi nhận ${fmtUsd(matched.commissionUsd, briefing.summary.currency)} hoa hồng${text.sharedBy}, từ ${matched.volumeLots.toFixed(2)} lot (chiếm ${matched.sharePercent}% tỷ trọng)${matched.r1Rate !== null ? ` với mức deal R1 ${matched.r1Rate}%` : ''}.`,
      highlights: [
        {
          label: text.commission,
          value: fmtUsd(matched.commissionUsd, briefing.summary.currency),
          tone: HEALTH_TONE_MAP[matched.health]
        },
        {
          label: 'Volume',
          value: `${matched.volumeLots.toFixed(2)} lots`,
          tone: ChatTone.INFO
        },
        {
          label: isEn ? 'Clawback' : 'Thu hồi',
          value: fmtUsd(matched.clawbackUsd, briefing.summary.currency),
          tone: matched.clawbackUsd > 0 ? ChatTone.DOWN : ChatTone.UP
        }
      ]
    };
  },

  [ChatIntent.SUMMARY]: (briefing, _msg, isEn) => {
    const { summary, tier } = briefing;
    const isPersonal = tier === PersonaTierEnum.F2;
    return {
      content:
        (isEn
          ? `${isPersonal ? 'Personal cashflow' : 'Downline cashflow'} stands at ${fmtUsd(summary.totalCommission, summary.currency)} commission, ${fmtUsd(summary.clawbackLoss, summary.currency)} clawback loss, and ${fmtUsd(summary.projected30dUsd, summary.currency)} 30D projected run-rate.`
          : `${isPersonal ? 'Dòng tiền cá nhân' : 'Dòng tiền tuyến dưới'} hiện ghi nhận ${fmtUsd(summary.totalCommission, summary.currency)} hoa hồng, thất thoát clawback ${fmtUsd(summary.clawbackLoss, summary.currency)}, và tốc độ dự phóng 30 ngày đạt ${fmtUsd(summary.projected30dUsd, summary.currency)}.`) +
        heldNote(summary, isEn),
      highlights: [
        {
          label: isEn ? 'Net Cashflow' : 'Dòng tiền ròng',
          value: fmtUsd(summary.netCashflow, summary.currency),
          tone: summary.netCashflow >= 0 ? ChatTone.UP : ChatTone.DOWN
        },
        {
          label: isEn ? '30D Projected' : 'Dự phóng 30N',
          value: fmtUsd(summary.projected30dUsd, summary.currency),
          tone: ChatTone.PRI
        }
      ]
    };
  }
};

/** Generates a zero-hallucination analytical reply directly from the current live briefing. */
export function synthesizeCashflowChatReply(params: {
  briefing: CashflowBriefing;
  message: string;
  locale: string;
  nowIso: string;
}): CashflowChatMessage {
  const isEn = params.locale.toLowerCase().startsWith('en');
  const intent = detectIntent(params.message, params.briefing.branches);
  const built = REPLY_BUILDERS[intent](params.briefing, params.message, isEn);

  return {
    id: `ai-reply-${Date.now()}`,
    role: ChatMessageRole.ASSISTANT,
    createdAt: params.nowIso,
    source: CashflowDataSource.LIVE_SYNTHESIS,
    ...built
  };
}
