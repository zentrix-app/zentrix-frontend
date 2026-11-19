'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ZCard, ZCardBody, ZCardHeader, ZGrid, ZSegmented } from '@/components/zentrix/primitives';
import type { F1Agent, NetworkOverview } from '../api/types';
import { AgentDetailCard } from './agent-detail-card';
import { AgentList } from './agent-list';
import { AgentTree } from './agent-tree';
import { TraderPanel } from './trader-panel';
import { UnlinkedBanner } from './unlinked-banner';
import { MotionSwap } from '@/components/zentrix/motion';

type TreeView = 'diagram' | 'list';

interface NetworkViewProps {
  data: NetworkOverview;
}

function applyR1(agent: F1Agent, rate: number): F1Agent {
  const today = new Date().toISOString().slice(0, 10);
  const history = agent.history.map((entry) =>
    entry.to === null ? { ...entry, to: today } : entry
  );
  return {
    ...agent,
    r1: rate,
    history: [{ rate, from: today, to: null }, ...history]
  };
}

export function NetworkView({ data }: NetworkViewProps) {
  const t = useTranslations('network.tree');
  const [agents, setAgents] = React.useState(data.agents);
  const [selectedId, setSelectedId] = React.useState(data.defaultAgentId);
  const [view, setView] = React.useState<TreeView>('diagram');

  const selected = agents.find((agent) => agent.id === selectedId) ?? agents[0];

  function handleSaveR1(agentId: string, rate: number): void {
    setAgents((prev) => prev.map((agent) => (agent.id === agentId ? applyR1(agent, rate) : agent)));
  }

  return (
    <ZGrid>
      <ZCard span={8} aria-label={t('ariaLabel')}>
        <ZCardHeader
          title={t('title')}
          action={
            <ZSegmented
              ariaLabel={t('viewAria')}
              value={view}
              onValueChange={setView}
              options={[
                { value: 'diagram', label: t('diagram') },
                { value: 'list', label: t('list') }
              ]}
            />
          }
        />
        <ZCardBody className='items-stretch gap-0 pt-6'>
          <MotionSwap swapKey={view}>
            {view === 'diagram' ? (
              <AgentTree
                root={data.root}
                agents={agents}
                hiddenCount={data.hiddenAgentCount}
                selectedId={selected.id}
                onSelect={setSelectedId}
              />
            ) : (
              <AgentList
                agents={agents}
                hiddenCount={data.hiddenAgentCount}
                selectedId={selected.id}
                onSelect={setSelectedId}
              />
            )}
          </MotionSwap>
          <MotionSwap swapKey={selected.id}>
            <TraderPanel agent={selected} />
          </MotionSwap>
          <UnlinkedBanner count={data.stats.unlinked} />
        </ZCardBody>
      </ZCard>
      <AgentDetailCard agent={selected} presets={data.r1Presets} onSaveR1={handleSaveR1} />
    </ZGrid>
  );
}
