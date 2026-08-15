'use client';

import React, { useMemo, useState, useEffect, memo } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  Position,
  MarkerType,
  ReactFlowProvider,
  useReactFlow
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useQuery } from '@tanstack/react-query';
import { brokerService, type Tier } from '@/lib/services';
import { Icons } from '@/components/icons';
import { IconMaximize, IconMinimize } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';

// Define custom styling for high-end Glassmorphic nodes
const nodeStyles = {
  F0: 'bg-gradient-to-r from-amber-600/30 via-purple-600/20 to-indigo-600/30 border-amber-500/40 text-amber-500 shadow-amber-500/5 hover:border-amber-500/60',
  F1: 'bg-card/80 border-indigo-500/30 text-indigo-400 shadow-indigo-500/5 hover:border-indigo-500/50',
  F2: 'bg-card/60 border-emerald-500/20 text-emerald-400 shadow-emerald-500/5 hover:border-emerald-500/40'
};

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

  const toggleF1 = (id: string) => {
    setExpandedF1Ids((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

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

      // Subtree width: F2 width is 100px, spacing is 115px
      const subtreeWidth = isExpanded && numF2s > 0 ? Math.max(140, numF2s * 115 - 15) : 140; // compact width when collapsed to sit next to each other

      f1Positions[f1.id] = {
        x: currentX + subtreeWidth / 2 - 65, // center the 130px F1 node
        width: subtreeWidth
      };

      currentX += subtreeWidth + 40; // 40px gap between subtrees
    });

    const centerRootX =
      numF1s > 0
        ? (f1Positions[f1Nodes[0].id].x + f1Positions[f1Nodes[numF1s - 1].id].x) / 2 - 5
        : 200;

    // 1. Root Node F0 / F1 (Current User)
    const isRootSelected = selectedNodeId === rootNode.id;
    const isF0 = rootNode.type === 'F0';

    nodesList.push({
      id: rootNode.id,
      type: 'default',
      data: {
        label: (
          <div className='flex flex-col items-center p-1.5 space-y-0.5 select-none'>
            <span className='text-[8px] font-black text-amber-500/60 uppercase tracking-widest leading-none'>
              {isF0 ? 'TỔNG ĐẠI LÝ' : 'ĐẠI LÝ F1 (BẠN)'}
            </span>
            <span className='text-[10px] font-extrabold text-foreground leading-none'>
              {rootNode.label}
            </span>
            <span className='text-[9px] font-bold text-muted-foreground/80 font-mono'>
              Vol: $
              {new Intl.NumberFormat('en-US', { notation: 'compact' }).format(rootNode.volume)}
            </span>
          </div>
        )
      },
      position: { x: centerRootX, y: 15 },
      sourcePosition: Position.Bottom,
      className: `rounded-2xl border backdrop-blur-md transition-all duration-300 ${
        isF0 ? nodeStyles.F0 : nodeStyles.F1
      } ${
        isRootSelected
          ? 'ring-2 ring-primary border-primary/70 shadow-lg shadow-primary/30 opacity-100 z-10'
          : hasSelection
            ? 'opacity-70 hover:opacity-100'
            : 'opacity-100'
      }`,
      style: { width: 140 }
    });

    // 2. F1 Child Nodes
    f1Nodes.forEach((f1) => {
      const isF1Selected = selectedNodeId === f1.id;
      const xPos = f1Positions[f1.id].x;

      nodesList.push({
        id: f1.id,
        type: 'default',
        data: {
          label: (
            <div className='flex flex-col items-center p-1.5 space-y-0.5 select-none'>
              <span className='text-[8px] font-black text-indigo-400/60 uppercase tracking-widest leading-none'>
                ĐẠI LÝ CẤP 1
              </span>
              <span className='text-[10px] font-extrabold text-foreground leading-none'>
                {f1.label}
              </span>
              <span className='text-[9px] font-bold text-muted-foreground/80 font-mono'>
                Vol: ${new Intl.NumberFormat('en-US', { notation: 'compact' }).format(f1.volume)}
              </span>
              <span className='text-[7px] text-primary/80 font-bold uppercase tracking-wider mt-0.5'>
                {expandedF1Ids.has(f1.id) ? '▲ Thu gọn F2' : '▼ Hiện F2'}
              </span>
            </div>
          )
        },
        position: { x: xPos, y: 150 },
        sourcePosition: Position.Bottom,
        targetPosition: Position.Top,
        className: `rounded-2xl border backdrop-blur-md transition-all duration-300 ${
          nodeStyles.F1
        } ${
          isF1Selected
            ? 'ring-2 ring-primary border-primary/70 shadow-lg shadow-primary/30 opacity-100 z-10'
            : hasSelection
              ? 'opacity-40 hover:opacity-100'
              : 'opacity-100'
        }`,
        style: { width: 130 }
      });

      // Add animated glowing edge from root to F1
      const rawEdge = treeData.edges.find((e) => e.source === rootNode.id && e.target === f1.id);
      if (rawEdge) {
        edgesList.push({
          id: rawEdge.id,
          source: rootNode.id,
          target: f1.id,
          animated: true,
          style: { stroke: 'rgba(99, 102, 241, 0.4)', strokeWidth: 1.5 },
          markerEnd: { type: MarkerType.ArrowClosed, color: 'rgba(99, 102, 241, 0.4)' }
        });
      }

      // 3. Render F2 child nodes ONLY if this F1 is expanded
      if (expandedF1Ids.has(f1.id)) {
        const f2Nodes = treeData.nodes.filter((n) => n.parentId === f1.id);
        const numF2s = f2Nodes.length;

        f2Nodes.forEach((f2, k) => {
          const isF2Selected = selectedNodeId === f2.id;
          // Perfect math to center F2 children symmetrically under their parent F1
          const xF2 =
            numF2s > 1
              ? xPos + 65 - (numF2s - 1) * 57.5 + k * 115 - 50 // Center of F1 is xPos + 65, F2 is 100 wide
              : xPos + 15; // Offsets by 15px to center 100px node under 130px node

          nodesList.push({
            id: f2.id,
            type: 'default',
            data: {
              label: (
                <div className='flex flex-col items-center p-1.5 space-y-0.5 select-none'>
                  <span className='text-[8px] font-black text-emerald-400/60 uppercase tracking-widest leading-none'>
                    TRADER F2
                  </span>
                  <span className='text-[10px] font-extrabold text-foreground leading-none'>
                    {f2.label}
                  </span>
                  <span className='text-[9px] font-bold text-muted-foreground/80 font-mono'>
                    Vol: $
                    {new Intl.NumberFormat('en-US', { notation: 'compact' }).format(f2.volume)}
                  </span>
                </div>
              )
            },
            position: { x: xF2, y: 290 },
            targetPosition: Position.Top,
            className: `rounded-2xl border backdrop-blur-md transition-all duration-300 ${
              nodeStyles.F2
            } ${
              isF2Selected
                ? 'ring-2 ring-primary border-primary/70 shadow-lg shadow-primary/30 opacity-100 z-10'
                : hasSelection
                  ? 'opacity-40 hover:opacity-100'
                  : 'opacity-100'
            }`,
            style: { width: 100 }
          });

          // Add edge from F1 to F2
          const rawF2Edge = treeData.edges.find((e) => e.source === f1.id && e.target === f2.id);
          if (rawF2Edge) {
            edgesList.push({
              id: rawF2Edge.id,
              source: f1.id,
              target: f2.id,
              animated: true,
              style: { stroke: 'rgba(16, 185, 129, 0.3)', strokeWidth: 1.2 },
              markerEnd: { type: MarkerType.ArrowClosed, color: 'rgba(16, 185, 129, 0.3)' }
            });
          }
        });
      }
    });

    return { nodes: nodesList, edges: edgesList };
  }, [treeData, expandedF1Ids, selectedNodeId]);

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
    ? 'fixed inset-0 z-50 bg-background/95 backdrop-blur-md p-6 h-screen w-screen flex flex-col border-none rounded-none select-none animate-in fade-in duration-300'
    : 'h-full min-h-[520px] w-full border border-border/40 rounded-3xl overflow-hidden bg-card/10 backdrop-blur-sm relative select-none animate-in fade-in duration-300 flex flex-col p-6';

  return (
    <div className={containerClasses}>
      <div className='absolute top-4 left-4 z-10 bg-background/80 border border-border/50 backdrop-blur-md py-1.5 px-3 rounded-lg text-[10px] font-bold text-muted-foreground shadow-sm'>
        SƠ ĐỒ HỆ THỐNG
      </div>

      {/* Screen Maximize / Minimize controls */}
      <div className='absolute top-4 right-4 z-10 flex items-center gap-2'>
        <Button
          variant='outline'
          size='sm'
          onClick={() => setIsFullscreen(!isFullscreen)}
          className='h-7 px-2.5 rounded-lg bg-background/80 border-border/50 backdrop-blur-md text-[10px] font-bold text-muted-foreground hover:text-foreground shadow-sm gap-1 transition-all'
        >
          {isFullscreen ? (
            <>
              <IconMinimize className='size-3.5 text-primary' />
              THU NHỎ
            </>
          ) : (
            <>
              <IconMaximize className='size-3.5 text-primary' />
              PHÓNG TO
            </>
          )}
        </Button>
      </div>

      <div className='flex-1 w-full min-h-0 relative mt-8'>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodeClick={(_, node) => {
            // If F1 node is clicked, toggle its expansion state
            if (node.id.startsWith('F1')) {
              toggleF1(node.id);
            }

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
            className='bg-background border border-border/50 rounded-lg text-foreground shadow-lg'
          />
          <Background gap={12} size={1} color='rgba(255, 255, 255, 0.05)' />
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
