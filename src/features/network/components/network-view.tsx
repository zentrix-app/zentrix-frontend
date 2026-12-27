'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import {
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZGrid,
  ZSegmented,
  zHiddenWhenStacked,
  zSpan
} from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { cn } from '@/lib/utils';
import type { F1Agent, NetworkOverview, NetworkTrader } from '../types';
import { useNetworkParams, useNetworkSearch } from '../hooks';
import { useNetworkOverview, useSetR1 } from '../queries';
import type { TreeData } from '../tree';
import { AgentDetailCard } from './agent-detail-card';
import { AgentList } from './agent-list';
import { NetworkTreeSkeleton } from './network-tree-skeleton';
import { NodeDetailDialog } from './node-detail-dialog';
import { createRateDrafts } from './rate-drafts';
import { SelectionHintCard } from './selection-hint-card';
import { TraderDetailCard } from './trader-detail-card';
import { TraderPanel } from './trader-panel';
import { UnlinkedBanner } from './unlinked-banner';
import { useNodeDetail } from './use-node-detail';
import { MotionSwap } from '@/components/zentrix/motion';

const NetworkTree = dynamic(() => import('./network-tree').then((mod) => mod.NetworkTree), {
  loading: () => <NetworkTreeSkeleton />,
  ssr: false
});

type TreeView = 'diagram' | 'list';

interface NetworkViewProps {
  // Server-loaded snapshot; the client query only refreshes it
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

export function NetworkView({ data: initialData }: NetworkViewProps) {
  const t = useTranslations('network.tree');
  const tFlow = useTranslations('network.flow');
  const tSelection = useTranslations('network.selection');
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
  // Not reactive: a keystroke in the rate form must not re-render the tree
  const [rateDrafts] = React.useState(createRateDrafts);

  React.useEffect(() => {
    if (data.agents && data.agents.length > 0) {
      setAgents(data.agents);
    }
  }, [data.agents]);

  const treeData = React.useMemo<TreeData>(
    () => ({ root: data.root, agents, unlinked: data.unlinked }),
    [data.root, agents, data.unlinked]
  );

  // O(1) lookup by node id; a trader also carries the F1 that owns them
  const { agentMap, traderMap } = React.useMemo(() => {
    const agentMap = new Map<string, F1Agent>();
    const traderMap = new Map<string, { trader: NetworkTrader; agent: F1Agent }>();
    for (const agent of agents) {
      agentMap.set(agent.id, agent);
      for (const trader of agent.traders) traderMap.set(trader.id, { trader, agent });
    }
    return { agentMap, traderMap };
  }, [agents]);

  const unlinkedMap = React.useMemo(() => {
    return new Map(data.unlinked.map((tr) => [tr.id, tr]));
  }, [data.unlinked]);

  const pickedTrader = traderMap.get(node);
  // F1 in focus: the picked one, or the owner of the picked trader
  const selected = pickedTrader?.agent ?? agentMap.get(node);
  const selectNode = (id: string): void => void setParams({ node: id });
  const detail = useNodeDetail(node, selectNode);

  function handleView(next: TreeView): void {
    setView(next);
    // The list has no search box, so a search left behind would narrow the export unseen
    void setSearch('');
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
    rateDrafts.clear(agentId);
    setAgents((prev) => prev.map((agent) => (agent.id === agentId ? applyR1(agent, rate) : agent)));
  }

  function renderDetail(): React.ReactNode {
    if (pickedTrader) {
      return (
        <TraderDetailCard
          trader={pickedTrader.trader}
          agentName={pickedTrader.agent.name}
          agentShortName={pickedTrader.agent.shortName}
        />
      );
    }
    if (selected) {
      return (
        <AgentDetailCard
          agent={selected}
          presets={data.r1Presets}
          rateDrafts={rateDrafts}
          onSaveR1={handleSaveR1}
        />
      );
    }
    return <SelectionHintCard trader={unlinkedMap.get(node)} />;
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
              <NetworkTree data={treeData} selectedId={node} onSelect={detail.select} />
            ) : (
              // No dialog here: it would cover the trader panel this list opens
              <AgentList agents={agents} selectedId={selected?.id ?? ''} onSelect={selectNode} />
            )}
          </MotionSwap>
          {view === 'list' && (
            <>
              {selected && (
                <MotionSwap swapKey={selected.id}>
                  <TraderPanel agent={selected} />
                </MotionSwap>
              )}
              {data.unlinked.length > 0 && <UnlinkedBanner count={data.unlinked.length} />}
            </>
          )}
          <p className='text-z-muted m-0 mt-4 text-[11px]'>{tFlow('allTime')}</p>
        </ZCardBody>
      </ZCard>
      {/* CSS hides it before hydration; one mounted form at a time keeps the typed rate in sync */}
      <div className={cn(zSpan(4), zHiddenWhenStacked, 'min-w-0 self-start')}>
        {!detail.isStacked && renderDetail()}
      </div>
      <NodeDetailDialog title={tSelection('ariaLabel')} open={detail.isOpen} onClose={detail.close}>
        {renderDetail()}
      </NodeDetailDialog>
    </ZGrid>
  );
}
