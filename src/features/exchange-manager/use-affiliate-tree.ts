import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  attachParents,
  buildHierarchy,
  filterHierarchy,
  getDefaultExpandedIds,
  type HierarchyBuild,
  type HierarchyFilter
} from './affiliate-tree';
import { useBrokerTree } from './queries';
import type { TreeEdge, TreeNode } from './types';

interface UseAffiliateTreeOptions {
  selectedExchangeId?: string;
  nodes?: TreeNode[];
  edges?: ReadonlyArray<Pick<TreeEdge, 'source' | 'target'>>;
  selectedNodeId?: string;
  onSelectNode?: (id: string | undefined, label: string | undefined) => void;
  isLoading?: boolean;
  defaultExpanded?: boolean;
}

export interface AffiliateTreeState extends HierarchyBuild, HierarchyFilter {
  searchQuery: string;
  isLoading: boolean;
  isEmpty: boolean;
  expandedIds: Set<string>;
  setSearchQuery: (query: string) => void;
  clearSearch: () => void;
  toggleExpand: (nodeId: string, event?: { stopPropagation: () => void }) => void;
  selectNode: (node: TreeNode) => void;
}

/** Owns data sourcing, search, expansion and selection for the affiliate tree directory. */
export function useAffiliateTree({
  selectedExchangeId,
  nodes: nodesProp,
  edges: edgesProp,
  selectedNodeId,
  onSelectNode,
  isLoading: isLoadingProp = false,
  defaultExpanded = true
}: UseAffiliateTreeOptions): AffiliateTreeState {
  const brokerSlug = selectedExchangeId || null;
  const hasPropNodes = !!nodesProp && nodesProp.length > 0;
  const { isLoading: isQueryLoading, data: treeData } = useBrokerTree(brokerSlug, !hasPropNodes);

  const nodes = useMemo(() => nodesProp ?? treeData?.nodes ?? [], [nodesProp, treeData]);
  const edges = useMemo(() => edgesProp ?? treeData?.edges ?? [], [edgesProp, treeData]);
  const isLoading = isLoadingProp || (!!brokerSlug && isQueryLoading && !hasPropNodes);

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() =>
    defaultExpanded && nodes.length ? getDefaultExpandedIds(nodes) : new Set<string>()
  );

  // Auto-expand default nodes once async nodes data arrives
  useEffect(() => {
    if (defaultExpanded && nodes.length > 0 && expandedIds.size === 0) {
      setExpandedIds(getDefaultExpandedIds(nodes));
    }
  }, [nodes, defaultExpanded, expandedIds.size]);

  const normalizedNodes = useMemo(() => attachParents(nodes, edges), [nodes, edges]);
  const hierarchy = useMemo(() => buildHierarchy(normalizedNodes), [normalizedNodes]);
  const filter = useMemo(
    () => filterHierarchy(hierarchy.rootNodes, searchQuery),
    [hierarchy.rootNodes, searchQuery]
  );

  // Reveal matches (and their ancestors) while searching
  useEffect(() => {
    if (filter.isFiltering && filter.matchedNodeIds.size > 0) {
      setExpandedIds((prev) => new Set([...prev, ...filter.matchedNodeIds]));
    }
  }, [filter.isFiltering, filter.matchedNodeIds]);

  const toggleExpand = useCallback((nodeId: string, event?: { stopPropagation: () => void }) => {
    event?.stopPropagation();
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(nodeId)) next.add(nodeId);
      return next;
    });
  }, []);

  const selectNode = useCallback(
    (node: TreeNode) => {
      if (selectedNodeId === node.id) onSelectNode?.(undefined, undefined);
      else onSelectNode?.(node.id, node.label || node.email || node.id);
    },
    [selectedNodeId, onSelectNode]
  );

  const clearSearch = useCallback(() => setSearchQuery(''), []);

  return {
    ...hierarchy,
    ...filter,
    searchQuery,
    isLoading,
    isEmpty: normalizedNodes.length === 0,
    expandedIds,
    setSearchQuery,
    clearSearch,
    toggleExpand,
    selectNode
  };
}
