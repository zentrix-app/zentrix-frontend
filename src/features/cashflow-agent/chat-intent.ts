import { ChatIntent } from './enums';
import type { DownlineCashflowNode } from './types';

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

export function findMatchedBranch(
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

export function detectIntent(message: string, branches: DownlineCashflowNode[]): ChatIntent {
  if (findMatchedBranch(message, branches)) return ChatIntent.BRANCH_DRILLDOWN;
  for (const [pattern, intent] of INTENT_PATTERNS) {
    if (pattern.test(message)) return intent;
  }
  return ChatIntent.SUMMARY;
}
