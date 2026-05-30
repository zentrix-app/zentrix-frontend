'use client';

import React, { useMemo } from 'react';
import ReactFlow, { Node, Edge, Controls, Background, Position, MarkerType } from 'reactflow';
import 'reactflow/dist/style.css';

// Define custom styling for high-end Glassmorphic nodes
const nodeStyles = {
  F0: 'bg-gradient-to-r from-amber-600/30 via-purple-600/20 to-indigo-600/30 border-amber-500/40 text-amber-500 shadow-amber-500/5',
  F1: 'bg-card/80 border-indigo-500/30 text-indigo-400 shadow-indigo-500/5',
  F2: 'bg-card/60 border-emerald-500/20 text-emerald-400 shadow-emerald-500/5 hover:border-emerald-500/40'
};

interface TreeDiagramProps {
  tier: 'F0' | 'F1' | 'F2';
  selectedExchangeId: string;
  onSelectNode: (nodeId: string, nodeLabel: string) => void;
  selectedNodeId?: string;
}

export function TreeDiagram({
  tier,
  selectedExchangeId,
  onSelectNode,
  selectedNodeId
}: TreeDiagramProps) {
  // Generate nodes & edges based on the user's tier
  const { nodes, edges } = useMemo(() => {
    const nodesList: Node[] = [];
    const edgesList: Edge[] = [];

    if (tier === 'F0') {
      // 1. Root Node F0
      const isF0Selected = selectedNodeId === 'F0';
      nodesList.push({
        id: 'F0',
        type: 'default',
        data: {
          label: (
            <div className='flex flex-col items-center p-1.5 space-y-0.5 select-none'>
              <span className='text-[8px] font-black text-amber-500/60 uppercase tracking-widest leading-none'>
                TỔNG ĐẠI LÝ
              </span>
              <span className='text-[10px] font-extrabold text-foreground leading-none'>
                Master F0
              </span>
              <span className='text-[9px] font-bold text-muted-foreground/80 font-mono'>
                Vol: $1,245K
              </span>
            </div>
          )
        },
        position: { x: 200, y: 10 },
        sourcePosition: Position.Bottom,
        className: `rounded-2xl border backdrop-blur-md transition-all duration-300 ${nodeStyles.F0} ${isF0Selected ? 'ring-2 ring-primary border-transparent scale-105' : ''}`,
        style: { width: 140 }
      });

      // 2. F1 Child Nodes
      const f1s = [
        { id: 'F1-X', label: 'Đại lý F1-X', vol: '$500K', x: 50 },
        { id: 'F1-Y', label: 'Đại lý F1-Y', vol: '$420K', x: 200 },
        { id: 'F1-Z', label: 'Đại lý F1-Z', vol: '$325K', x: 350 }
      ];

      f1s.forEach((f1) => {
        const isF1Selected = selectedNodeId === f1.id;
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
                  Vol: {f1.vol}
                </span>
              </div>
            )
          },
          position: { x: f1.x, y: 120 },
          sourcePosition: Position.Bottom,
          targetPosition: Position.Top,
          className: `rounded-2xl border backdrop-blur-md transition-all duration-300 ${nodeStyles.F1} ${isF1Selected ? 'ring-2 ring-primary border-transparent scale-105' : ''}`,
          style: { width: 130 }
        });

        // Add animated glowing edges from F0 to F1
        edgesList.push({
          id: `e-F0-${f1.id}`,
          source: 'F0',
          target: f1.id,
          animated: true,
          style: { stroke: 'rgba(99, 102, 241, 0.4)', strokeWidth: 1.5 },
          markerEnd: { type: MarkerType.ArrowClosed, color: 'rgba(99, 102, 241, 0.4)' }
        });
      });

      // 3. F2 Child Nodes under F1-X for visualization
      const f2s = [
        { id: 'F2-A', label: 'Trader F2-A', vol: '$210K', x: 0 },
        { id: 'F2-B', label: 'Trader F2-B', vol: '$235K', x: 100 },
        { id: 'F2-C', label: 'Trader F2-C', vol: '$55K', x: 200 }
      ];

      f2s.forEach((f2) => {
        const isF2Selected = selectedNodeId === f2.id;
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
                  Vol: {f2.vol}
                </span>
              </div>
            )
          },
          position: { x: f2.x, y: 230 },
          targetPosition: Position.Top,
          className: `rounded-2xl border backdrop-blur-md transition-all duration-300 ${nodeStyles.F2} ${isF2Selected ? 'ring-2 ring-primary border-transparent scale-105' : ''}`,
          style: { width: 120 }
        });

        edgesList.push({
          id: `e-F1-X-${f2.id}`,
          source: 'F1-X',
          target: f2.id,
          animated: true,
          style: { stroke: 'rgba(16, 185, 129, 0.3)', strokeWidth: 1.2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: 'rgba(16, 185, 129, 0.3)' }
        });
      });
    } else if (tier === 'F1') {
      // Root Node F1 (Absolute anonymity of F0)
      const isF1Selected = selectedNodeId === 'F1';
      nodesList.push({
        id: 'F1',
        type: 'default',
        data: {
          label: (
            <div className='flex flex-col items-center p-1.5 space-y-0.5 select-none'>
              <span className='text-[8px] font-black text-indigo-400/60 uppercase tracking-widest leading-none'>
                ĐẠI LÝ F1 (BẠN)
              </span>
              <span className='text-[10px] font-extrabold text-foreground leading-none'>
                Đại lý F1
              </span>
              <span className='text-[9px] font-bold text-muted-foreground/80 font-mono'>
                Vol: $500K
              </span>
            </div>
          )
        },
        position: { x: 200, y: 15 },
        sourcePosition: Position.Bottom,
        className: `rounded-2xl border backdrop-blur-md transition-all duration-300 ${nodeStyles.F1} ${isF1Selected ? 'ring-2 ring-primary border-transparent scale-105' : ''}`,
        style: { width: 140 }
      });

      // F2 Child Nodes under this F1
      const f2s = [
        { id: 'F2-A', label: 'Trader F2-A', vol: '$210K', x: 20 },
        { id: 'F2-B', label: 'Trader F2-B', vol: '$235K', x: 140 },
        { id: 'F2-C', label: 'Trader F2-C', vol: '$55K', x: 260 },
        { id: 'F2-D', label: 'Trader F2-D', vol: '$0K', x: 380 }
      ];

      f2s.forEach((f2) => {
        const isF2Selected = selectedNodeId === f2.id;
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
                  Vol: {f2.vol}
                </span>
              </div>
            )
          },
          position: { x: f2.x, y: 150 },
          targetPosition: Position.Top,
          className: `rounded-2xl border backdrop-blur-md transition-all duration-300 ${nodeStyles.F2} ${isF2Selected ? 'ring-2 ring-primary border-transparent scale-105' : ''}`,
          style: { width: 110 }
        });

        edgesList.push({
          id: `e-F1-${f2.id}`,
          source: 'F1',
          target: f2.id,
          animated: true,
          style: { stroke: 'rgba(16, 185, 129, 0.3)', strokeWidth: 1.2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: 'rgba(16, 185, 129, 0.3)' }
        });
      });
    }

    return { nodes: nodesList, edges: edgesList };
  }, [tier, selectedNodeId]);

  return (
    <div className='h-[450px] w-full border border-border/40 rounded-3xl overflow-hidden bg-card/10 backdrop-blur-sm relative select-none'>
      <div className='absolute top-4 left-4 z-10 bg-background/80 border border-border/50 backdrop-blur-md py-1.5 px-3 rounded-lg text-[10px] font-bold text-muted-foreground shadow-sm'>
        SƠ ĐỒ HỆ THỐNG
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodeClick={(_, node) => {
          // Extract text label
          const label =
            node.id === 'F0'
              ? 'Tổng Đại Lý'
              : node.id.includes('F1')
                ? `Đại lý F1-${node.id.split('-')[1] || 'Cục bộ'}`
                : `Trader F2-${node.id.split('-')[1] || 'Cục bộ'}`;
          onSelectNode(node.id, label);
        }}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        className='font-semibold text-[11px]'
        zoomOnScroll={false}
        zoomOnPinch={false}
        panOnDrag={true}
        preventScrolling={true}
      >
        <Controls
          showInteractive={false}
          className='bg-background border border-border/50 rounded-lg text-foreground shadow-lg'
        />
        <Background gap={12} size={1} color='rgba(255, 255, 255, 0.05)' />
      </ReactFlow>
    </div>
  );
}
