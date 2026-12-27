'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import PageContainer from '@/components/layout/page-container';
import { ZGrid, ZPill } from '@/components/zentrix/primitives';
import { useAppAuth } from '@/lib/auth';
import { PersonaTier, tierOfPersona, type ViewPersona } from '@/lib/view-persona';
import { DEFAULT_LOCALE } from '../constants';
import { CashflowDataSource, CashflowPeriod } from '../enums';
import { useCashflowBriefingQuery, useTradeActivityQuery } from '../queries';
import { useCashflowChat } from '../use-cashflow-chat';
import { ActionPlaybookCard } from './action-playbook-card';
import { AiCopilotDrawer } from './ai-copilot-drawer';
import { CashflowAgentError } from './cashflow-agent-error';
import { CashflowAgentSkeleton } from './cashflow-agent-skeleton';
import { CashflowBriefingHero } from './cashflow-briefing-hero';
import { CashflowHeaderActions } from './cashflow-header-actions';
import { ChurnRadarCard } from './churn-radar-card';
import { ClawbackMonitorCard } from './clawback-monitor-card';
import { DealMarginSimulator } from './deal-margin-simulator';
import { PersonalCashflowSections } from './personal-cashflow-sections';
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

  const { productAnalysis } = briefing;
  const { currency } = briefing.summary;
  const isAiSource = briefing.source === CashflowDataSource.AI_BACKEND;

  return (
    <PageContainer
      pageEyebrow={
        <span className='inline-flex items-center gap-2'>
          <span>{t('meta.title')}</span>
          <ZPill tone='info' dot className='h-5 text-[11px]'>
            {isAiSource ? t('briefing.sourceAi') : t('briefing.sourceLive')}
          </ZPill>
        </span>
      }
      pageTitle={isPersonal ? t('header.personalTitle') : t('header.downlineTitle')}
      pageDescription={
        isPersonal ? t('header.personalDescription') : t('header.downlineDescription')
      }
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
          <PersonalCashflowSections
            briefing={briefing}
            activity={activityQuery.data ?? null}
            onAsk={(prompt) => chat.ask(prompt)}
          />
        ) : (
          <>
            <CashflowBriefingHero briefing={briefing} />
            {productAnalysis && (
              <ProductAnalysisCard
                analysis={productAnalysis}
                period={briefing.period}
                currency={currency}
                onAskAi={(prompt) => chat.ask(prompt)}
              />
            )}
            <ActionPlaybookCard
              items={briefing.playbook}
              onAskAi={(prompt, branchId) =>
                chat.ask(
                  prompt,
                  briefing.branches.find((b) => b.id === branchId)
                )
              }
            />
            <DealMarginSimulator
              tier={tier}
              branches={briefing.branches}
              viewerR2Rate={briefing.viewerR2Rate}
              currency={currency}
              onAskBranch={(branch) =>
                chat.ask(t('branches.analyzePrompt', { name: branch.name }), branch)
              }
            />
            <ClawbackMonitorCard
              clawback={briefing.clawback}
              currency={currency}
              onAskClawback={() => chat.ask(t('prompts.clawbackText'))}
            />
            <ChurnRadarCard
              signals={briefing.churnSignals}
              currency={currency}
              span={productAnalysis ? 12 : 6}
            />
            {!productAnalysis && (
              <SymbolMixCard items={briefing.symbolMix} currency={currency} span={6} />
            )}
          </>
        )}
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
