'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import PageContainer from '@/components/layout/page-container';
import { ZGrid, type ZSpan } from '@/components/zentrix/primitives';
import { useAppAuth } from '@/lib/auth';
import { PersonaTier, tierOfPersona, type ViewPersona } from '@/lib/view-persona';
import { DEFAULT_LOCALE } from '../constants';
import { CashflowPeriod } from '../enums';
import { useCashflowBriefingQuery, useTradeActivityQuery } from '../queries';
import { useCashflowChat } from '../use-cashflow-chat';
import { ActionPlaybookCard } from './action-playbook-card';
import { AiCopilotDrawer } from './ai-copilot-drawer';
import { CashflowAgentError } from './cashflow-agent-error';
import { CashflowAgentSkeleton } from './cashflow-agent-skeleton';
import { CashflowBriefingHero } from './cashflow-briefing-hero';
import { CashflowHeaderActions } from './cashflow-header-actions';
import { ChurnRadarCard } from './churn-radar-card';
import { ClawbackMonitorCard, hasRecallDetails } from './clawback-monitor-card';
import { DealMarginSimulator } from './deal-margin-simulator';
import { PersonalSummaryCard } from './personal-summary-card';
import { ProductAnalysisCard } from './product-analysis-card';
import { SymbolMixCard } from './symbol-mix-card';

interface CashflowAgentViewProps {
  persona: ViewPersona;
  locale?: string;
}

export function CashflowAgentView({ persona, locale = DEFAULT_LOCALE }: CashflowAgentViewProps) {
  const t = useTranslations('cashflowAgent');
  const { user, isLoaded } = useAppAuth();
  const tier = tierOfPersona(persona);
  const isPersonal = tier === PersonaTier.F2;
  const [period, setPeriod] = React.useState<CashflowPeriod>(CashflowPeriod.THIRTY_DAYS);

  const briefingQuery = useCashflowBriefingQuery(persona, period, locale);
  const activityQuery = useTradeActivityQuery(period, isPersonal);
  const briefing = briefingQuery.data;
  const chat = useCashflowChat({ briefing, tier, period, locale });
  const hasTenantContext = Boolean(user?.tenantId && user?.tenantUserId);

  if (briefingQuery.isError || (isLoaded && !hasTenantContext)) {
    return (
      <CashflowAgentError
        error={briefingQuery.error}
        onRetry={() => void briefingQuery.refetch()}
      />
    );
  }
  if (!briefing || (isPersonal && activityQuery.isPending)) return <CashflowAgentSkeleton />;

  const { productAnalysis, churnSignals, clawback, symbolMix, branches } = briefing;
  const { currency } = briefing.summary;
  const showRadar = !isPersonal && churnSignals.length > 0;
  const showRecalls = hasRecallDetails(clawback);
  const showSymbols = !productAnalysis && symbolMix.length > 1;
  // Two cards share a row; the symbols come last, so they take a row alone when they are third
  const detailCards = [showRadar, showRecalls, showSymbols].filter(Boolean).length;
  const detailSpan: ZSpan = detailCards === 1 ? 12 : 6;
  const symbolSpan: ZSpan = detailCards === 2 ? 6 : 12;

  return (
    <PageContainer
      pageTitle={t('meta.title')}
      pageHeaderAction={
        <CashflowHeaderActions
          period={period}
          onPeriodChange={setPeriod}
          isRefreshing={briefingQuery.isFetching}
          onRefresh={() => {
            void briefingQuery.refetch();
            if (isPersonal) void activityQuery.refetch();
          }}
          onOpenChat={() => chat.setIsOpen(true)}
        />
      }
    >
      <ZGrid className='items-stretch'>
        {isPersonal ? (
          <PersonalSummaryCard briefing={briefing} activity={activityQuery.data ?? null} />
        ) : (
          <CashflowBriefingHero briefing={briefing} />
        )}
        <ActionPlaybookCard
          items={briefing.playbook}
          onAskAi={(prompt, branchId) =>
            chat.ask(
              prompt,
              branches.find((b) => b.id === branchId)
            )
          }
        />
        {productAnalysis && (
          <ProductAnalysisCard
            analysis={productAnalysis}
            period={briefing.period}
            currency={currency}
            onAskAi={(prompt) => chat.ask(prompt)}
          />
        )}
        {!isPersonal && branches.length > 0 && (
          <DealMarginSimulator
            tier={tier}
            branches={branches}
            viewerR2Rate={briefing.viewerR2Rate}
            currency={currency}
            onAskBranch={(branch) =>
              chat.ask(t('dealMargin.askPrompt', { name: branch.name }), branch)
            }
          />
        )}
        {showRadar && (
          <ChurnRadarCard signals={churnSignals} currency={currency} span={detailSpan} />
        )}
        {showRecalls && (
          <ClawbackMonitorCard clawback={clawback} currency={currency} span={detailSpan} />
        )}
        {showSymbols && <SymbolMixCard items={symbolMix} currency={currency} span={symbolSpan} />}
      </ZGrid>

      <AiCopilotDrawer
        open={chat.isOpen}
        onOpenChange={chat.setIsOpen}
        messages={chat.messages}
        suggestedPrompts={briefing.suggestedPrompts}
        selectedBranchName={chat.branchName}
        isSending={chat.isSending}
        onClearBranch={chat.clearBranch}
        onResetChat={chat.reset}
        onSendMessage={(message) => chat.send(message)}
      />
    </PageContainer>
  );
}
