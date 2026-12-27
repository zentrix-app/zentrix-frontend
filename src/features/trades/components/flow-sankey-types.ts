import type { FlowTooltip } from './flow-hover';

// self = the viewer, agent/trader = the others on the way
export type FlowNodeTone = 'self' | 'agent' | 'trader';

export interface FlowNode {
  key: string;
  title: string;
  // Second line of the label; `after` is the amount left once the broker took its part back
  detail: string;
  after?: string;
  received: number;
  passed: number;
  // On the band that leaves this node
  passedLabel: string;
  tone: FlowNodeTone;
}

export interface FlowModel {
  sourceTitle: string;
  sourceValue: string;
  // In the order the money takes; the first one receives the whole source
  nodes: FlowNode[];
  ariaLabel: string;
  tooltips: Record<string, FlowTooltip>;
}
