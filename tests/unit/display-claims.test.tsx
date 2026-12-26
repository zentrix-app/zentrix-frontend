import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { createTranslator } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CashflowDataSource,
  CashflowHealthStatus,
  CashflowPeriod,
  DealEfficiencyFlag
} from '@/features/cashflow-agent/enums';
import { synthesizeCashflowChatReply } from '@/features/cashflow-agent/analyzer';
import type { CashflowBriefing } from '@/features/cashflow-agent/types';
import { formatLots, formatRebate } from '@/features/exchange-manager/format';
import { NetworkRole } from '@/features/network/types';
import { PersonaTierEnum, type PersonaTier } from '@/lib/view-persona';
import enCashflow from '@/locales/en/cashflowAgent.json';
import enNetwork from '@/locales/en/network.json';
import enTrade from '@/locales/en/trade.json';
import viCashflow from '@/locales/vi/cashflowAgent.json';
import viNetwork from '@/locales/vi/network.json';
import viTrade from '@/locales/vi/trade.json';
import { replyTranslator } from '../helpers/cashflow-reply';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator, createTranslator }));
const { TransactionRow } = await import('@/features/exchange-manager/components/transaction-rows');

const LAN = 'Trần Thị Lan';

describe('promises of a message', () => {
  it('trades and deals never claim that somebody was told', () => {
    const texts = JSON.stringify([enTrade, enNetwork.network.r1, viTrade, viNetwork.network.r1]);
    expect(texts).not.toMatch(/notif|e-?mail|thông báo|đã báo/i);
  });
});

describe('small amounts and missing figures of the exchange page', () => {
  it('keeps small rebates visible and missing ones unknown', () => {
    expect(formatRebate(0.12)).toBe('$0.12');
    expect(formatRebate(0.0042)).toBe('$0.0042');
    expect(formatRebate(0)).toBe('$0.00');
    expect(formatRebate(1302.09)).toBe('$1,302.09');
    expect(formatRebate(null)).toBe('—');
    expect(formatLots(null)).toBe('—');
    expect(formatLots(0)).toBe('0.00');
  });

  it('renders them in a transaction row', () => {
    const tx = { id: 'TX-1', userId: '1', userLabel: 'T', createdAt: '2026-12-01' };
    const html = renderToStaticMarkup(
      <table>
        <tbody>
          <TransactionRow
            tx={{ ...tx, volume: null, rebate: 0.12, quarter: 'Q4', month: 'Dec', year: 2026 }}
          />
        </tbody>
      </table>
    );
    expect(html).toContain('$0.12');
    expect(html).toContain('—');
  });
});

describe('branch totals in the cashflow text', () => {
  const values = { name: LAN, amount: '1302.09', currency: 'USD', lots: '5' };
  const summary = (locale: 'en' | 'vi', unit: string) =>
    createTranslator({ locale, messages: locale === 'en' ? enCashflow : viCashflow })(
      'cashflowAgent.insights.topBranchSummary',
      { ...values, unit }
    );

  it('names the branch for an F0 and the trader for an F1', () => {
    expect(summary('en', 'branch')).toBe(
      `${LAN}'s branch earned 1302.09 USD commission for the agent and traders together, across 5 traded lots.`
    );
    expect(summary('vi', 'branch')).toBe(
      `Nhánh ${LAN} ghi nhận 1302.09 USD hoa hồng cho đại lý và trader, từ 5 lot giao dịch.`
    );
    expect(summary('en', 'trader')).toBe(
      `Trader ${LAN} earned 1302.09 USD commission, across 5 traded lots.`
    );
    expect(summary('vi', 'trader')).toBe(
      `Trader ${LAN} ghi nhận 1302.09 USD hoa hồng, từ 5 lot giao dịch.`
    );
  });

  it.each([
    'briefing.headlineDownline',
    'briefing.headlinePersonal',
    'insights.personalSummaryBody'
  ])('mentions held commission in %s only when there is some', (key) => {
    const text = (locale: 'en' | 'vi', hasHeld: string) =>
      createTranslator({ locale, messages: locale === 'en' ? enCashflow : viCashflow })(
        `cashflowAgent.${key}` as 'cashflowAgent.briefing.headlinePersonal',
        {
          active: 1,
          branches: 1,
          commission: '9.00',
          projected: '9.00',
          available: '2.00',
          currency: 'USD',
          hasHeld,
          held: '7.00'
        }
      );
    expect(text('en', 'yes')).toMatch(/7\.00 USD (in the wallet )?is awaiting settlement/);
    expect(text('vi', 'yes')).toContain('7.00 USD đang chờ đối soát');
    expect(text('en', 'no')).not.toContain('settlement');
    expect(text('vi', 'no')).not.toContain('đối soát');
  });

  const briefing = (tier: PersonaTier): CashflowBriefing => ({
    generatedAt: '',
    period: CashflowPeriod.THIRTY_DAYS,
    tier,
    source: CashflowDataSource.LIVE_SYNTHESIS,
    healthScore: 80,
    healthStatus: CashflowHealthStatus.HEALTHY,
    headlineKey: '',
    headlineParams: {},
    summary: {
      totalCommission: 1,
      grossCommission: 1,
      clawbackLoss: 0,
      clawbackRatePercent: 0,
      totalVolumeLots: 5,
      availableBalance: 1,
      heldBalance: 0,
      pendingPayout: 0,
      withdrawnTotal: 0,
      netCashflow: 1,
      dailyRunRateUsd: 0,
      projected30dUsd: 0,
      momentumPct: null,
      activeBranchesCount: 1,
      unlinkedCount: 0,
      currency: 'USD'
    },
    playbook: [],
    branches: [
      {
        id: 'lan',
        name: LAN,
        code: 'LAN',
        role: NetworkRole.F1,
        volumeLots: 5,
        commissionUsd: 1302.09,
        clawbackUsd: 0,
        sharePercent: 100,
        r1Rate: null,
        r2Rate: null,
        spreadMarginPct: null,
        efficiencyFlag: DealEfficiencyFlag.BALANCED,
        health: CashflowHealthStatus.HEALTHY,
        subMemberCount: 1
      }
    ],
    clawback: {
      totalLossUsd: 0,
      grossUsd: 0,
      ratePercent: 0,
      affectedTradesCount: 0,
      bySymbol: [],
      offenders: []
    },
    churnSignals: [],
    symbolMix: [],
    viewerR2Rate: null,
    suggestedPrompts: []
  });

  it.each(['top', LAN])('answers "%s" about the branch, not the person', (message) => {
    const reply = (tier: PersonaTier, locale: 'en' | 'vi') =>
      synthesizeCashflowChatReply({
        briefing: briefing(tier),
        message,
        t: replyTranslator(locale),
        nowIso: ''
      }).content;
    expect(reply(PersonaTierEnum.F0, 'vi')).toContain(`Nhánh ${LAN}`);
    expect(reply(PersonaTierEnum.F0, 'vi')).toContain('cho đại lý và trader');
    expect(reply(PersonaTierEnum.F0, 'en')).toContain(`${LAN}'s branch`);
    expect(reply(PersonaTierEnum.F1, 'vi')).not.toMatch(/nhánh/i);
    expect(reply(PersonaTierEnum.F1, 'en')).toContain(`Trader ${LAN}`);
  });
});
