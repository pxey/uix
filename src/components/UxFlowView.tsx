import React, { useState } from 'react';
import { ArrowRight, ExternalLink, GitBranch, Layers, Plus, Trash2 } from 'lucide-react';
import { PageDocument, UxFlowEdge, UxFlowGraph, UxFlowNode } from '../types/builder';
import { generateElementId } from '../engine/schema';

interface UxFlowViewProps {
  flow: UxFlowGraph;
  pages: PageDocument[];
  onChangeFlow: (next: UxFlowGraph) => void;
  onOpenPageInCanvas: (pageId: string) => void;
  onMaterializeFlow: () => void;
}

export const UxFlowView: React.FC<UxFlowViewProps> = ({
  flow,
  pages,
  onChangeFlow,
  onOpenPageInCanvas,
  onMaterializeFlow,
}) => {
  const [newNodeTitle, setNewNodeTitle] = useState('');
  const [newNodeKind, setNewNodeKind] = useState<UxFlowNode['kind']>('screen');
  const [connectFrom, setConnectFrom] = useState(flow.nodes[0]?.id || '');
  const [connectTo, setConnectTo] = useState(flow.nodes[1]?.id || '');
  const [triggerLabel, setTriggerLabel] = useState('Click CTA');

  const handleAddNode = () => {
    if (!newNodeTitle.trim()) return;
    const count = flow.nodes.length;
    const node: UxFlowNode = {
      id: generateElementId('flow'),
      title: newNodeTitle.trim(),
      kind: newNodeKind,
      goal: 'Define user action and transition outcome.',
      x: 60 + (count % 3) * 280,
      y: 60 + Math.floor(count / 3) * 190,
      primaryComponentTypes: ['heading', 'button'],
    };
    onChangeFlow({ ...flow, nodes: [...flow.nodes, node] });
    setNewNodeTitle('');
  };

  const handleAddEdge = () => {
    if (!connectFrom || !connectTo || connectFrom === connectTo) return;
    const edge: UxFlowEdge = {
      id: generateElementId('edge'),
      from: connectFrom,
      to: connectTo,
      triggerLabel: triggerLabel.trim() || 'Next',
    };
    onChangeFlow({ ...flow, edges: [...flow.edges, edge] });
  };

  const handleRemoveNode = (id: string) => {
    onChangeFlow({
      ...flow,
      nodes: flow.nodes.filter((n) => n.id !== id),
      edges: flow.edges.filter((e) => e.from !== id && e.to !== id),
    });
  };

  const nodeMap = new Map(flow.nodes.map((n) => [n.id, n]));

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-zinc-950">
      {/* Flow Toolbar */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-blue-600" />
          <span className="font-semibold text-slate-900 dark:text-zinc-100">
            {flow.title}
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-500 tabular-nums">
            {flow.nodes.length} nodes · {flow.edges.length} connections
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newNodeTitle}
            onChange={(e) => setNewNodeTitle(e.target.value)}
            placeholder="Add flow step / screen..."
            aria-label="New flow node title"
            className="px-2.5 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent text-xs"
          />
          <select
            value={newNodeKind}
            onChange={(e) => setNewNodeKind(e.target.value as UxFlowNode['kind'])}
            aria-label="Flow node type"
            className="px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
          >
            <option value="screen">Screen</option>
            <option value="entry">Entry</option>
            <option value="decision">Decision</option>
            <option value="action">Action</option>
          </select>
          <button
            type="button"
            onClick={handleAddNode}
            className="px-2.5 py-1 rounded bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Node</span>
          </button>

          <span className="h-4 w-px bg-slate-200 dark:bg-zinc-700" aria-hidden="true" />

          <button
            type="button"
            onClick={onMaterializeFlow}
            className="px-3 py-1 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700 flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Build Screens from Flow</span>
          </button>
        </div>
      </div>

      {/* Edge Builder Strip */}
      <div className="px-4 py-2 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/60 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 font-medium">Connect Journey:</span>
        <select
          value={connectFrom}
          onChange={(e) => setConnectFrom(e.target.value)}
          aria-label="From node"
          className="px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
        >
          {flow.nodes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.title}
            </option>
          ))}
        </select>
        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
        <select
          value={connectTo}
          onChange={(e) => setConnectTo(e.target.value)}
          aria-label="To node"
          className="px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
        >
          {flow.nodes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.title}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={triggerLabel}
          onChange={(e) => setTriggerLabel(e.target.value)}
          placeholder="Trigger label"
          aria-label="Transition trigger label"
          className="px-2 py-1 rounded border border-slate-200 dark:border-zinc-700 bg-transparent w-36"
        />
        <button
          type="button"
          onClick={handleAddEdge}
          className="px-2.5 py-1 rounded border border-slate-200 dark:border-zinc-700 font-medium hover:bg-slate-100 dark:hover:bg-zinc-800"
        >
          Link Step
        </button>
      </div>

      {/* Interactive Node & SVG Edge Board */}
      <div className="flex-1 relative overflow-auto studio-dot-grid p-8">
        <div className="relative min-w-[920px] min-h-[560px]">
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            <defs>
              <marker
                id="flow-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#3B82F6" />
              </marker>
            </defs>
            {flow.edges.map((edge) => {
              const from = nodeMap.get(edge.from);
              const to = nodeMap.get(edge.to);
              if (!from || !to) return null;
              const x1 = from.x + 220;
              const y1 = from.y + 56;
              const x2 = to.x;
              const y2 = to.y + 56;
              const mx = (x1 + x2) / 2;
              const pathD = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
              return (
                <g key={edge.id}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="2"
                    markerEnd="url(#flow-arrow)"
                  />
                  <rect
                    x={mx - 42}
                    y={(y1 + y2) / 2 - 11}
                    width="84"
                    height="20"
                    rx="4"
                    fill="#EFF6FF"
                    stroke="#BFDBFE"
                  />
                  <text
                    x={mx}
                    y={(y1 + y2) / 2 + 3}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#1D4ED8"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {edge.triggerLabel.slice(0, 14)}
                  </text>
                </g>
              );
            })}
          </svg>

          {flow.nodes.map((node) => {
            const matchedPage =
              pages.find((p) => p.id === node.linkedPageId) ||
              pages.find((p) => p.name.toLowerCase() === node.title.toLowerCase());

            return (
              <div
                key={node.id}
                style={{ left: `${node.x}px`, top: `${node.y}px` }}
                className="absolute w-[220px] rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400">
                    {node.kind.toUpperCase()}
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete flow node ${node.title}`}
                    onClick={() => handleRemoveNode(node.id)}
                    className="p-0.5 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                  {node.title}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 m-0 leading-snug">
                  {node.goal}
                </p>
                <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-zinc-800">
                  {matchedPage ? (
                    <button
                      type="button"
                      onClick={() => onOpenPageInCanvas(matchedPage.id)}
                      className="text-[11px] font-medium text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <span>Open Screen</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400">Unlinked step</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
