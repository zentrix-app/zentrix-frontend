'use client';

import { useMemo } from 'react';
import { Sankey, Tooltip, ResponsiveContainer } from 'recharts';
import type { FlowData } from '@/lib/types/flow';

interface FlowSankeyProps {
  data: FlowData;
}

const tierColors: Record<string, string> = {
  broker: '#3b82f6',
  f0: '#a855f7',
  f1: '#22c55e',
  f2: '#f97316',
};

export function FlowSankey({ data }: FlowSankeyProps) {
  const sankeyData = useMemo(() => {
    const nodeMap = new Map(data.nodes.map((n, i) => [n.id, i]));
    return {
      nodes: data.nodes.map((n) => ({ name: n.name, type: n.type })),
      links: data.links.map((l) => ({
        source: nodeMap.get(l.source) ?? 0,
        target: nodeMap.get(l.target) ?? 0,
        value: l.value,
      })),
    };
  }, [data]);

  return (
    <ResponsiveContainer width="100%" height={400}>
      <Sankey
        data={sankeyData}
        nodePadding={40}
        nodeWidth={20}
        linkCurvature={0.5}
        margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
      >
        <Tooltip />
      </Sankey>
    </ResponsiveContainer>
  );
}