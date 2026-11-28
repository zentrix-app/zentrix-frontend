import type { FlowTooltip } from './flow-hover';

// self = viewer's own share, group = aggregated branch, agent/trader = individual downline
export type FlowNodeTone = 'self' | 'group' | 'agent' | 'trader';

export interface FlowNode {
  key: string;
  title: string;
  original: number;
  clawback: number;
  tone: FlowNodeTone;
  children?: FlowNode[];
}

export interface FlowModel {
  sourceTitle: string;
  sourceValue: string;
  total: number;
  nodes: FlowNode[];
  ariaLabel: string;
  tooltips: Record<string, FlowTooltip>;
}
