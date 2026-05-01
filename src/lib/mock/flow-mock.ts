import type { FlowData } from '@/lib/types/flow';

export const mockFlowData: FlowData = {
  nodes: [
    { id: 'broker_exness', name: 'Exness', type: 'broker', totalRebate: 100000 },
    { id: 'broker_icmarkets', name: 'IC Markets', type: 'broker', totalRebate: 75000 },
    { id: 'f0_1', name: 'CM Vietnam', type: 'f0', totalRebate: 50000 },
    { id: 'f0_2', name: 'CM Thailand', type: 'f0', totalRebate: 45000 },
    { id: 'f1_1', name: 'IB Bangkok', type: 'f1', totalRebate: 15000 },
    { id: 'f1_2', name: 'IB Chiang Mai', type: 'f1', totalRebate: 12000 },
    { id: 'f2_1', name: 'User A', type: 'f2', totalRebate: 3000 },
    { id: 'f2_2', name: 'User B', type: 'f2', totalRebate: 2500 },
  ],
  links: [
    { source: 'broker_exness', target: 'f0_1', value: 50000 },
    { source: 'broker_exness', target: 'f0_2', value: 45000 },
    { source: 'broker_icmarkets', target: 'f0_2', value: 25000 },
    { source: 'f0_1', target: 'f1_1', value: 15000 },
    { source: 'f0_1', target: 'f2_1', value: 3000 },
    { source: 'f0_2', target: 'f1_2', value: 12000 },
    { source: 'f0_2', target: 'f2_2', value: 2500 },
  ],
};