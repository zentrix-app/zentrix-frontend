'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton, ZGrid, ZPill } from '@/components/zentrix/primitives';
import { ZSegmented } from '@/components/zentrix/segmented';
import { useAppAuth } from '@/lib/auth';
import { PersonaTierEnum, tierOfPersona, type ViewPersona } from '@/lib/view-persona';
import { DEFAULT_LOCALE, PERIOD_OPTIONS } from '../constants';
import { cashflowErrorKind } from '../errors';
import { CashflowDataSource, CashflowPeriod, ChatMessageRole } from '../enums';
import { useCashflowBriefingQuery, useCashflowChatMutation } from '../queries';
import type { CashflowChatMessage, DownlineCashflowNode } from '../types';
import { ActionPlaybookCard } from './action-playbook-card';
import { AiCopilotDrawer } from './ai-copilot-drawer';
import { CashflowAgentError } from './cashflow-agent-error';
import { CashflowAgentSkeleton } from './cashflow-agent-skeleton';
import { CashflowBriefingHero } from './cashflow-briefing-hero';
import { ChurnRadarCard } from './churn-radar-card';
import { ClawbackMonitorCard } from './clawback-monitor-card';
import { DealMarginSimulator } from './deal-margin-simulator';
import { SymbolMixCard } from './symbol-mix-card';

interface CashflowAgentViewProps {
  persona: ViewPersona;
  locale?: string;
}

export function CashflowAgentView({ persona, locale = DEFAULT_LOCALE }: CashflowAgentViewProps) {
  const t = useTranslations('cashflowAgent');
  const { user, isLoaded } = useAppAuth();
  const isAuthLoading = !isLoaded;
  const tier = tierOfPersona(persona);
  const isPersonal = tier === PersonaTierEnum.F2;

  const [period, setPeriod] = React.useState<CashflowPeriod>(CashflowPeriod.THIRTY_DAYS);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<CashflowChatMessage[]>([]);
  const [selectedBranch, setSelectedBranch] = React.useState<{
    id: string;
    name: string;
  } | null>(null);

  const briefingQuery = useCashflowBriefingQuery(persona, period, locale);
  const chatMutation = useCashflowChatMutation();

  const periodOptions = React.useMemo(
    () =>
      PERIOD_OPTIONS.map((value) => ({
        value,
        label: t(`periods.${value}`)
      })),
    [t]
  );

  function sendPrompt(text: string, branchOverrideId?: string) {
    const briefing = briefingQuery.data;
    if (!briefing || !user?.tenantId || !user?.tenantUserId) return;

    const userMsg: CashflowChatMessage = {
      id: `user-${Date.now()}`,
      role: ChatMessageRole.USER,
      content: text,
      createdAt: new Date().toISOString()
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);

    chatMutation.mutate(
      {
        tenantId: user.tenantId,
        tenantUserId: user.tenantUserId,
        tier,
        period,
        locale,
        message: text,
        branchId: branchOverrideId ?? selectedBranch?.id,
        briefing,
        history: nextMessages.map((m) => ({ role: m.role, content: m.content }))
      },
      {
        onSuccess: (reply) => {
          setMessages((prev) => [...prev, reply]);
        },
        onError: (error) => {
          toast.error(t(`chat.errorToasts.${cashflowErrorKind(error)}`));
        }
      }
    );
  }

  function openDrawerWithPrompt(prompt: string, branch?: { id: string; name: string }) {
    if (branch) setSelectedBranch(branch);
    setDrawerOpen(true);
    sendPrompt(prompt, branch?.id);
  }

  function handleAskBranch(branch: DownlineCashflowNode) {
    openDrawerWithPrompt(t('branches.analyzePrompt', { name: branch.name }), {
      id: branch.id,
      name: branch.name
    });
  }

  function handleAskPlaybook(prompt: string, branchId?: string) {
    const matched = branchId
      ? briefingQuery.data?.branches.find((b) => b.id === branchId)
      : undefined;
    openDrawerWithPrompt(prompt, matched ? { id: matched.id, name: matched.name } : undefined);
  }

  const hasTenantContext = Boolean(user?.tenantId && user?.tenantUserId);

  if (briefingQuery.isError || (!isAuthLoading && !hasTenantContext)) {
    return (
      <CashflowAgentError
        error={briefingQuery.error}
        onRetry={() => void briefingQuery.refetch()}
      />
    );
  }
  if (!briefingQuery.data) return <CashflowAgentSkeleton />;

  const briefing = briefingQuery.data;
  const sourceLabel =
    briefing.source === CashflowDataSource.AI_BACKEND
      ? t('briefing.sourceAi')
      : t('briefing.sourceLive');

  return (
    <PageContainer
      pageEyebrow={
        <span className='inline-flex items-center gap-2'>
          <span>{t('meta.title')}</span>
          <ZPill tone='info' dot className='h-5 text-[11px]'>
            {sourceLabel}
          </ZPill>
        </span>
      }
      pageTitle={isPersonal ? t('header.personalTitle') : t('header.downlineTitle')}
      pageDescription={
        isPersonal ? t('header.personalDescription') : t('header.downlineDescription')
      }
      pageHeaderAction={
        <div className='flex flex-wrap items-center gap-2.5'>
          <ZSegmented
            value={period}
            onValueChange={setPeriod}
            options={periodOptions}
            ariaLabel={t('periods.ariaLabel')}
          />
          <ZButton
            variant='default'
            size='md'
            disabled={briefingQuery.isFetching}
            onClick={() => void briefingQuery.refetch()}
          >
            <Icons.refresh size={15} className={briefingQuery.isFetching ? 'animate-spin' : ''} />
            {t('header.refresh')}
          </ZButton>
          <ZButton variant='primary' size='md' onClick={() => setDrawerOpen(true)}>
            <Icons.zAiAgent size={15} />
            {t('chat.openDrawerCta')}
          </ZButton>
        </div>
      }
    >
      <ZGrid className='items-stretch'>
        <CashflowBriefingHero briefing={briefing} />

        <ActionPlaybookCard items={briefing.playbook} onAskAi={handleAskPlaybook} />

        {!isPersonal && (
          <DealMarginSimulator
            tier={tier}
            branches={briefing.branches}
            viewerR2Rate={briefing.viewerR2Rate}
            currency={briefing.summary.currency}
            onAskBranch={handleAskBranch}
          />
        )}

        <ClawbackMonitorCard
          clawback={briefing.clawback}
          currency={briefing.summary.currency}
          span={isPersonal ? 6 : 5}
          onAskClawback={() => openDrawerWithPrompt(t('prompts.clawbackText'))}
        />

        {!isPersonal && (
          <ChurnRadarCard signals={briefing.churnSignals} currency={briefing.summary.currency} />
        )}

        <SymbolMixCard items={briefing.symbolMix} currency={briefing.summary.currency} span={6} />
      </ZGrid>

      <AiCopilotDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        messages={messages}
        suggestedPrompts={briefing.suggestedPrompts}
        selectedBranchName={selectedBranch?.name}
        isSending={chatMutation.isPending}
        onClearBranch={() => setSelectedBranch(null)}
        onResetChat={() => setMessages([])}
        onSendMessage={(msg) => sendPrompt(msg)}
      />
    </PageContainer>
  );
}
