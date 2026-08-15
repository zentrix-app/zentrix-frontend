'use client';

import React, { useMemo, useState, useEffect, memo, useCallback } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  MarkerType,
  ReactFlowProvider,
  useReactFlow
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useQuery } from '@tanstack/react-query';
import { brokerService, type Tier } from '@/lib/services';
import { Icons } from '@/components/icons';
import {
  IconMaximize,
  IconMinimize,
  IconChevronDown,
  IconChevronUp,
  IconFocus2
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { CustomTreeNode } from './custom-tree-node';
import { cn } from '@/lib/utils';

interface TreeDiagramProps {
  tier: 'F0' | 'F1' | 'F2';
  selectedExchangeId: string;
  selectedNodeId?: string;
  onSelectNode?: (id: string, tier: Tier) => void;
}

function TreeFlowContent({
  tier: _tier,
  selectedExchangeId,
  selectedNodeId,
  onSelectNode
}: TreeDiagramProps) {
  const { fitView } = useReactFlow();
  const brokerSlug = selectedExchangeId || null;
  const { isLoading, data: treeData } = useQuery({
    queryKey: ['brokers', 'tree', brokerSlug],
    queryFn: () => brokerService.getTree(brokerSlug),
    enabled: !!brokerSlug
  });

  const [expandedF1Ids, setExpandedF1Ids] = useState<Set<string>>(new Set(['F1-X', 'F1-Y']));
  const [isFullscreen, setIsFullscreen] = useState(false);

  const nodeTypes = useMemo(() => ({ customTreeNode: CustomTreeNode }), []);

  const toggleF1 = useCallback((id: string) => {
    setExpandedF1Ids((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const allF1Ids = useMemo(() => {
    if (!treeData?.nodes) return [];
    return treeData.nodes.filter((n) => n.parentId).map((n) => n.id);
  }, [treeData]);

  const areAllExpanded = useMemo(() => {
    return allF1Ids.length > 0 && allF1Ids.every((id) => expandedF1Ids.has(id));
  }, [allF1Ids, expandedF1Ids]);

  const handleToggleAllSubtrees = useCallback(() => {
    if (areAllExpanded) {
      setExpandedF1Ids(new Set());
    } else {
      setExpandedF1Ids(new Set(allF1Ids));
    }
  }, [areAllExpanded, allF1Ids]);

  const handleFitView = useCallback(() => {
    fitView({ padding: 0.25, duration: 400 });
  }, [fitView]);

  // Trigger fitView with animated transition whenever F1 expansions or fullscreen state change
  useEffect(() => {
    if (!isLoading && treeData) {
      const timer = setTimeout(() => {
        fitView({ padding: 0.25, duration: 400 });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [expandedF1Ids, isFullscreen, isLoading, treeData, fitView]);

  // Generate nodes & edges based on the database tree data
  const { nodes, edges } = useMemo(() => {
    if (!treeData || !treeData.nodes) return { nodes: [], edges: [] };

    const nodesList: Node[] = [];
    const edgesList: Edge[] = [];

    // Find the root node of the tree
    const rootNode = treeData.nodes.find((n) => !n.parentId || n.type === 'F0');
    if (!rootNode) return { nodes: [], edges: [] };

    const hasSelection = !!selectedNodeId;
    const f1Nodes = treeData.nodes.filter((n) => n.parentId === rootNode.id);
    const numF1s = f1Nodes.length;

    // Recalculate F1 offsets dynamically: collapsed sitting closely, expanded taking more space
    const f1Positions: Record<string, { x: number; width: number }> = {};
    let currentX = 50;

    f1Nodes.forEach((f1) => {
      const isExpanded = expandedF1Ids.has(f1.id);
      const f2s = treeData.nodes.filter((n) => n.parentId === f1.id);
      const numF2s = f2s.length;

      // Subtree width: F2 width is 120px, spacing is 135px
      const subtreeWidth = isExpanded && numF2s > 0 ? Math.max(155, numF2s * 135 - 15) : 155;

      f1Positions[f1.id] = {
        x: currentX + subtreeWidth / 2 - 72.5, // center 145px F1 node
        width: subtreeWidth
      };

      currentX += subtreeWidth + 45; // 45px gap between subtrees
    });

    const centerRootX =
      numF1s > 0 ? (f1Positions[f1Nodes[0].id].x + f1Positions[f1Nodes[numF1s - 1].id].x) / 2 : 200;

    // 1. Root Node (F0 / F1)
    const isRootSelected = selectedNodeId === rootNode.id;
    const isF0 = rootNode.type === 'F0';

    nodesList.push({
      id: rootNode.id,
      type: 'customTreeNode',
      data: {
        tier: isF0 ? 'F0' : 'F1',
        label: rootNode.label,
        volume: rootNode.volume,
        isF0Root: true,
        hasSelection,
        isSelected: isRootSelected
      },
      position: { x: centerRootX, y: 15 }
    });

    // 2. F1 Child Nodes
    f1Nodes.forEach((f1) => {
      const isF1Selected = selectedNodeId === f1.id;
      const xPos = f1Positions[f1.id].x;
      const f2Nodes = treeData.nodes.filter((n) => n.parentId === f1.id);
      const isExpanded = expandedF1Ids.has(f1.id);

      nodesList.push({
        id: f1.id,
        type: 'customTreeNode',
        data: {
          tier: 'F1',
          label: f1.label,
          volume: f1.volume,
          isExpanded,
          hasChildren: f2Nodes.length > 0,
          onToggleExpand: toggleF1,
          hasSelection,
          isSelected: isF1Selected
        },
        position: { x: xPos, y: 150 }
      });

      // Add animated glowing edge from root to F1
      const rawEdge = treeData.edges.find((e) => e.source === rootNode.id && e.target === f1.id);
      if (rawEdge) {
        edgesList.push({
          id: rawEdge.id,
          source: rootNode.id,
          target: f1.id,
          animated: true,
          style: { stroke: 'rgba(99, 102, 241, 0.65)', strokeWidth: 2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: 'rgba(99, 102, 241, 0.7)' }
        });
      }

      // 3. Render F2 child nodes ONLY if this F1 is expanded
      if (isExpanded) {
        const numF2s = f2Nodes.length;

        f2Nodes.forEach((f2, k) => {
          const isF2Selected = selectedNodeId === f2.id;
          // Center F2 children symmetrically under parent F1
          const xF2 = numF2s > 1 ? xPos + 72.5 - (numF2s - 1) * 67.5 + k * 135 - 60 : xPos + 12.5;

          nodesList.push({
            id: f2.id,
            type: 'customTreeNode',
            data: {
              tier: 'F2',
              label: f2.label,
              volume: f2.volume,
              hasSelection,
              isSelected: isF2Selected
            },
            position: { x: xF2, y: 295 }
          });

          // Add edge from F1 to F2
          const rawF2Edge = treeData.edges.find((e) => e.source === f1.id && e.target === f2.id);
          if (rawF2Edge) {
            edgesList.push({
              id: rawF2Edge.id,
              source: f1.id,
              target: f2.id,
              animated: true,
              style: { stroke: 'rgba(16, 185, 129, 0.55)', strokeWidth: 1.5 },
              markerEnd: { type: MarkerType.ArrowClosed, color: 'rgba(16, 185, 129, 0.6)' }
            });
          }
        });
      }
    });

    return { nodes: nodesList, edges: edgesList };
  }, [treeData, expandedF1Ids, selectedNodeId, toggleF1]);

  if (isLoading) {
    return (
      <div className='h-full min-h-[520px] w-full border border-border/40 rounded-3xl overflow-hidden bg-card/10 backdrop-blur-sm flex flex-col items-center justify-center relative animate-pulse'>
        <div className='absolute top-4 left-4 bg-background/80 border border-border/50 backdrop-blur-md py-1.5 px-3 rounded-lg text-[10px] font-bold text-muted-foreground shadow-sm animate-pulse'>
          ĐANG TẢI SƠ ĐỒ...
        </div>
        <Icons.spinner className='size-8 text-primary animate-spin' />
        <span className='text-[10px] font-bold text-muted-foreground mt-2 animate-pulse'>
          Đang tải dữ liệu mạng lưới...
        </span>
      </div>
    );
  }

  const containerClasses = isFullscreen
    ? 'fixed inset-0 z-50 bg-background/95 backdrop-blur-xl p-4 sm:p-6 h-screen w-screen flex flex-col border-none rounded-none select-none animate-in fade-in duration-200'
    : 'h-full w-full rounded-2xl overflow-hidden bg-card/10 backdrop-blur-md relative select-none animate-in fade-in duration-200 flex flex-col';

  return (
    <div className={containerClasses}>
      {/* Top Left Header Status Badge */}
      <div className='absolute top-3 left-3 z-10 bg-background/80 border border-border/50 backdrop-blur-md py-1.5 px-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-muted-foreground shadow-md pointer-events-none'>
        SƠ ĐỒ HỆ THỐNG
      </div>

      {/* Top Right Unified Glass Toolbar Controls */}
      <div className='absolute top-3 right-3 z-10 flex items-center gap-1 bg-background/80 border border-border/50 backdrop-blur-md p-1 rounded-xl shadow-lg'>
        {/* Smart Subtree Toggle (Expand/Collapse All) */}
        <Button
          variant='ghost'
          size='sm'
          onClick={handleToggleAllSubtrees}
          title={areAllExpanded ? 'Thu gọn tất cả nhánh F2' : 'Mở rộng tất cả nhánh F2'}
          className='h-7 px-2 rounded-lg text-muted-foreground hover:text-foreground active:scale-95 transition-all duration-150 gap-1'
        >
          {areAllExpanded ? (
            <>
              <IconChevronUp className='size-3.5 text-indigo-400' />
              <span className='hidden md:inline text-[10px] font-black uppercase'>THU GỌN</span>
            </>
          ) : (
            <>
              <IconChevronDown className='size-3.5 text-indigo-400' />
              <span className='hidden md:inline text-[10px] font-black uppercase'>MỞ RỘNG</span>
            </>
          )}
        </Button>

        {/* Fit View Button */}
        <Button
          variant='ghost'
          size='sm'
          onClick={handleFitView}
          title='Căn chỉnh góc nhìn vừa khung hình'
          className='h-7 px-2 rounded-lg text-muted-foreground hover:text-foreground active:scale-95 transition-all duration-150 gap-1'
        >
          <IconFocus2 className='size-3.5 text-primary' />
          <span className='hidden md:inline text-[10px] font-black uppercase'>CĂN CHỈNH</span>
        </Button>

        {/* Fullscreen Toggle Button */}
        <Button
          variant='ghost'
          size='sm'
          onClick={() => setIsFullscreen(!isFullscreen)}
          title={isFullscreen ? 'Thu nhỏ màn hình' : 'Phóng to màn hình'}
          className={cn(
            'h-7 px-2 rounded-lg transition-all duration-150 active:scale-95 gap-1',
            isFullscreen
              ? 'bg-primary/20 text-primary font-black shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {isFullscreen ? (
            <>
              <IconMinimize className='size-3.5 text-primary' />
              <span className='hidden md:inline text-[10px] font-black uppercase'>THU NHỎ</span>
            </>
          ) : (
            <>
              <IconMaximize className='size-3.5 text-primary' />
              <span className='hidden md:inline text-[10px] font-black uppercase'>PHÓNG TO</span>
            </>
          )}
        </Button>
      </div>

      <div className='flex-1 w-full min-h-0 relative mt-8'>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, node) => {
            const tierLabel = (
              node.id.includes('F1') ? 'F1' : node.id.includes('F2') ? 'F2' : 'F0'
            ) as Tier;
            onSelectNode?.(node.id, tierLabel);
          }}
          fitView
          fitViewOptions={{ padding: 0.25 }}
          className='font-semibold text-[11px]'
          zoomOnScroll={true}
          zoomOnPinch={true}
          panOnDrag={true}
          preventScrolling={false}
        >
          <Controls
            showInteractive={true}
            className='bg-background/90 border border-border/50 backdrop-blur-md rounded-xl text-foreground shadow-xl'
          />
          <Background gap={14} size={1} color='rgba(255, 255, 255, 0.06)' />
        </ReactFlow>
      </div>
    </div>
  );
}

export const TreeDiagram = memo(
  function TreeDiagram(props: TreeDiagramProps) {
    return (
      <ReactFlowProvider>
        <TreeFlowContent {...props} />
      </ReactFlowProvider>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.tier === nextProps.tier &&
      prevProps.selectedExchangeId === nextProps.selectedExchangeId &&
      prevProps.selectedNodeId === nextProps.selectedNodeId
    );
  }
);
