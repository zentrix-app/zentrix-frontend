'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { ZCard, ZCardBody, ZCardHeader, ZGrid, ZSegmented } from '@/components/zentrix/primitives';
import { Icons } from '@/components/icons';
import { useAppUser } from '@/lib/auth';
import { ViewPersona } from '@/lib/view-persona';
import type { F1Agent, NetworkOverview } from '../types';
import { useNetworkParams, useNetworkSearch } from '../hooks';
import { useNetworkOverview, useSetR1 } from '../queries';
import { TreeMode, type TreeData } from '../tree';
import { AgentDetailCard } from './agent-detail-card';
import { AgentList } from './agent-list';
import { SelectionHintCard } from './selection-hint-card';
import { TraderPanel } from './trader-panel';
import { UnlinkedBanner } from './unlinked-banner';
import { MotionSwap } from '@/components/zentrix/motion';

const NetworkTree = dynamic(() => import('./network-tree').then((mod) => mod.NetworkTree), {
  loading: () => (
    <div className='flex h-80 w-full items-center justify-center'>
      <Icons.spinner className='size-8 animate-spin text-muted-foreground' />
    </div>
  ),
  ssr: false
});

type TreeView = 'diagram' | 'list';

interface NetworkViewProps {
  // Server-loaded snapshot; the client query only refreshes it
  data: NetworkOverview;
  persona?: ViewPersona;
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

export function NetworkView({
  data: initialData,
  persona: _persona = ViewPersona.F0
}: NetworkViewProps) {
  const t = useTranslations('network.tree');
  const { user } = useAppUser();

  const tenantId = user?.tenantId;
  const tenantUserId = user?.tenantUserId;

  const { data: remoteData } = useNetworkOverview(tenantId, tenantUserId);
  const data = remoteData ?? initialData;

  const [agents, setAgents] = React.useState<F1Agent[]>(data.agents);
  const [view, setView] = React.useState<TreeView>('diagram');
  const [{ node }, setParams] = useNetworkParams(data.defaultAgentId);
  const [, setSearch] = useNetworkSearch();
  const setR1Mutation = useSetR1();

  React.useEffect(() => {
    if (data.agents && data.agents.length > 0) {
      setAgents(data.agents);
    }
  }, [data.agents]);

  const treeData = React.useMemo<TreeData>(
    () => ({ mode: TreeMode.NETWORK, root: data.root, agents, unlinked: data.unlinked }),
    [data.root, agents, data.unlinked]
  );

  // Map index for O(1) lookup: agentId -> F1Agent, traderId -> owner F1Agent
  const agentMap = React.useMemo(() => {
    const map = new Map<string, F1Agent>();
    for (const agent of agents) {
      map.set(agent.id, agent);
      for (const trader of agent.traders) {
        map.set(trader.id, agent);
      }
    }
    return map;
  }, [agents]);

  const unlinkedMap = React.useMemo(() => {
    return new Map(data.unlinked.map((tr) => [tr.id, tr]));
  }, [data.unlinked]);

  const selected = agentMap.get(node);
  const unlinkedTrader = unlinkedMap.get(node);

  function handleView(next: TreeView): void {
    setView(next);
    // The list has no search box, so a search left behind would narrow the export unseen
    void setSearch('');
  }

  function handleSelect(id: string | null): void {
    // Empty string keeps "nothing selected" distinct from the default F1
    void setParams({ node: id ?? '' });
  }

  // Local state changes only after the backend accepted the rate; errors reach the panel
  async function handleSaveR1(agentId: string, rate: number): Promise<void> {
    if (!tenantId || !tenantUserId) throw new Error('Missing tenant scope');
    await setR1Mutation.mutateAsync({
      tenantId,
      f0TenantUserId: tenantUserId,
      f1TenantUserId: agentId,
      rate: rate.toFixed(2)
    });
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
              onValueChange={handleView}
              options={[
                { value: 'diagram', label: t('diagram') },
                { value: 'list', label: t('list') }
              ]}
            />
          }
        />
        <ZCardBody className='items-stretch gap-0 pt-5 max-[700px]:pt-3'>
          <MotionSwap swapKey={view}>
            {view === 'diagram' ? (
              <NetworkTree data={treeData} selectedId={node} onSelect={handleSelect} />
            ) : (
              <AgentList agents={agents} selectedId={selected?.id ?? ''} onSelect={handleSelect} />
            )}
          </MotionSwap>
          {view === 'list' && (
            <>
              {selected && (
                <MotionSwap swapKey={selected.id}>
                  <TraderPanel agent={selected} />
                </MotionSwap>
              )}
              <UnlinkedBanner count={data.stats.unlinked} />
            </>
          )}
        </ZCardBody>
      </ZCard>
      {selected ? (
        <AgentDetailCard agent={selected} presets={data.r1Presets} onSaveR1={handleSaveR1} />
      ) : (
        <SelectionHintCard trader={unlinkedTrader} />
      )}
    </ZGrid>
  );
}
