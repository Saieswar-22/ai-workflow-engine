import React, {
  useCallback,
  useRef,
  useState,
  useEffect,
  useImperativeHandle,
  forwardRef,
} from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  Panel,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

// ─── Central registry ────────────────────────────────────────────────────────
// All node type definitions, the React Flow nodeTypes map, and the
// node factory live in nodeRegistry.js.
// To add a new node type, edit ONLY that file.
import {
  NODE_DEFINITIONS,
  NODE_TYPES_MAP,
  getNodeDefinition,
  createNode,
  resetNodeCounter,
} from './nodeRegistry';

import { Trash2, Info } from 'lucide-react';

// ─── Graph integrity helper ─────────────────────────────────────────────────
// filterEdges maintains graph integrity by removing edges whose source or
// target nodes no longer exist in the current node list.  It is applied on
// load (to strip orphaned edges from old saves), on every node deletion, and
// immediately before saving so the JSON sent to the backend always satisfies:
//   ∀ edge ∈ edges : edge.source ∈ nodeIds ∧ edge.target ∈ nodeIds
const filterEdges = (nodes, edges) => {
  const nodeIds = new Set(nodes.map((n) => n.id));
  return edges.filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target));
};

// ─── Default edge style ──────────────────────────────────────────────────────
const DEFAULT_EDGE_OPTIONS = {
  style: { strokeWidth: 2, stroke: '#94a3b8' },
  markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
  animated: false,
};

// ─── Node Properties Panel ───────────────────────────────────────────────────
function NodePropertiesPanel({ node, onChange, onClose }) {
  if (!node) return null;

  const { type, data } = node;

  const update = (key, value) => {
    onChange(node.id, { ...data, [key]: value });
  };

  return (
    <div className="absolute right-0 top-0 bottom-0 w-72 bg-white border-l border-gray-200 shadow-xl z-10 flex flex-col overflow-hidden rounded-r-xl">
      {/* Panel header */}
      <div
        className={`flex items-center justify-between px-4 py-3 bg-gradient-to-r ${getNodeDefinition(type)?.gradient || 'from-gray-500 to-gray-600'
          }`}
      >
        <span className="text-sm font-bold text-white uppercase tracking-wide">
          {getNodeDefinition(type)?.label || type} Properties
        </span>
        <button
          onClick={onClose}
          className="text-white/70 hover:text-white text-lg leading-none"
          aria-label="Close properties"
        >
          ✕
        </button>
      </div>

      {/* Fields */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">

        {/* ── Start node ── */}
        {type === 'start' && (
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              Label
            </label>
            <input
              type="text"
              value={data.label || ''}
              onChange={(e) => update('label', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-400 focus:border-transparent outline-none"
              placeholder="Workflow entry point"
            />
          </div>
        )}

        {/* ── Prompt node ── */}
        {type === 'prompt' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                Prompt
              </label>
              <textarea
                value={data.prompt || ''}
                onChange={(e) => update('prompt', e.target.value)}
                rows={5}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-violet-400 focus:border-transparent outline-none resize-none"
                placeholder="Enter your prompt here…"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                Model
              </label>
              <select
                value={data.model || 'gpt-4o'}
                onChange={(e) => update('model', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-violet-400 focus:border-transparent outline-none bg-white"
              >
                <option value="gpt-4o">gpt-4o</option>
                <option value="gpt-4o-mini">gpt-4o-mini</option>
                <option value="gpt-3.5-turbo">gpt-3.5-turbo</option>
                <option value="claude-3-5-sonnet">claude-3-5-sonnet</option>
                <option value="claude-3-haiku">claude-3-haiku</option>
                <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                Temperature
                <span className="ml-1 font-normal normal-case text-gray-400">
                  (0.0 – 2.0)
                </span>
              </label>
              <input
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={data.temperature ?? 0.7}
                onChange={(e) => update('temperature', parseFloat(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-violet-400 focus:border-transparent outline-none"
              />
              <div className="mt-1">
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.1}
                  value={data.temperature ?? 0.7}
                  onChange={(e) => update('temperature', parseFloat(e.target.value))}
                  className="w-full accent-violet-500"
                />
              </div>
            </div>
            <div className="rounded-lg bg-violet-50 border border-violet-100 p-3 flex gap-2">
              <Info className="w-4 h-4 text-violet-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-violet-600 leading-relaxed">
                AI execution is not yet active. These fields are saved for Phase 5 integration.
              </p>
            </div>
          </>
        )}

        {/* ── API Request node ── */}
        {type === 'apiRequest' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                Method
              </label>
              <select
                value={data.method || 'GET'}
                onChange={(e) => update('method', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-sky-400 focus:border-transparent outline-none bg-white"
              >
                {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                URL
              </label>
              <input
                type="url"
                value={data.url || ''}
                onChange={(e) => update('url', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-sky-400 focus:border-transparent outline-none"
                placeholder="https://api.example.com/endpoint"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                Request Body (JSON)
              </label>
              <textarea
                value={data.body || ''}
                onChange={(e) => update('body', e.target.value)}
                rows={4}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-sky-400 focus:border-transparent outline-none font-mono resize-none"
                placeholder='{ "key": "value" }'
              />
            </div>
          </>
        )}

        {/* ── Output node ── */}
        {type === 'output' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                Label
              </label>
              <input
                type="text"
                value={data.label || ''}
                onChange={(e) => update('label', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent outline-none"
                placeholder="Workflow result / end"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                Output Format
              </label>
              <select
                value={data.format || 'json'}
                onChange={(e) => update('format', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent outline-none bg-white"
              >
                <option value="json">JSON</option>
                <option value="text">Plain Text</option>
                <option value="markdown">Markdown</option>
              </select>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Main WorkflowBuilder component ─────────────────────────────────────────
const WorkflowBuilder = forwardRef(function WorkflowBuilder(
  { initialJson, onChange },
  ref
) {
  const reactFlowWrapper = useRef(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const reactFlowInstanceRef = useRef(null);
  const [selectedNode, setSelectedNode] = useState(null);
  // Note: node ID generation is handled by createNode() in nodeRegistry.js

  // ── Load initial JSON ────────────────────────────────────────────────────
  useEffect(() => {
    if (!initialJson) return;

    const flowNodes = initialJson.nodes || [];
    const flowEdges = initialJson.edges || [];

    if (flowNodes.length > 0 || flowEdges.length > 0) {
      // Sync the registry's module-level counter so new nodes
      // never collide with IDs from the loaded workflow.
      const maxId = flowNodes.reduce((acc, n) => {
        const num = parseInt(n.id?.replace('node-', '') || '0', 10);
        return Math.max(acc, isNaN(num) ? 0 : num);
      }, 0);
      resetNodeCounter(maxId + 1);

      setNodes(flowNodes);
      // Strip any orphaned edges that reference nodes absent from this save.
      setEdges(filterEdges(flowNodes, flowEdges));
    }

    // After loading, defer fitView so React Flow re-measures the container
    // once the flexbox layout has fully settled. Without this, the viewport
    // is calculated against the pre-paint container size.
    const rafId = requestAnimationFrame(() => {
      reactFlowInstanceRef.current?.fitView({ padding: 0.2 });
    });
    return () => cancelAnimationFrame(rafId);
  }, [initialJson]);

  // ── Keep instance ref in sync (avoids stale-closure in effects) ─────────
  useEffect(() => {
    reactFlowInstanceRef.current = reactFlowInstance;
  }, [reactFlowInstance]);

  // ── Post-mount viewport recalculation ───────────────────────────────────
  // React Flow's onInit fires during the first commit, before the browser has
  // finished painting the flex/grid container to its final dimensions.  A
  // double-rAF (two animation frames) ensures we recalculate after layout is
  // stable — this fixes the 75%-width bug seen when creating a new workflow.
  useEffect(() => {
    if (!reactFlowInstance) return;
    let rafId = requestAnimationFrame(() => {
      rafId = requestAnimationFrame(() => {
        reactFlowInstance.fitView({ padding: 0.2 });
      });
    });
    return () => cancelAnimationFrame(rafId);
  }, [reactFlowInstance]);

  // ── Expose getJson() to parent via ref ───────────────────────────────────
  useImperativeHandle(ref, () => ({
    getJson: () => {
      if (!reactFlowInstance) {
        // Fallback: sanitise in-state edges before returning.
        return { nodes, edges: filterEdges(nodes, edges) };
      }
      const flow = reactFlowInstance.toObject();
      // Apply filterEdges immediately before saving so the JSON sent to the
      // backend always has every edge's source and target in the node list.
      return { nodes: flow.nodes, edges: filterEdges(flow.nodes, flow.edges) };
    },
  }));

  // ── Track changes ────────────────────────────────────────────────────────
  const notifyChange = useCallback(() => {
    if (onChange) onChange();
  }, [onChange]);

  // ── Connect two nodes ────────────────────────────────────────────────────
  const onConnect = useCallback(
    (connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            ...DEFAULT_EDGE_OPTIONS,
            id: `edge-${Date.now()}`,
          },
          eds
        )
      );
      notifyChange();
    },
    [setEdges, notifyChange]
  );

  // ── Drop from palette onto canvas ────────────────────────────────────────
  // Uses the centralised createNode() factory from nodeRegistry.js.
  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow-nodetype');
      if (!type || !reactFlowInstance) return;

      const bounds = reactFlowWrapper.current.getBoundingClientRect();
      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      const newNode = createNode(type, position);
      if (!newNode) return; // unknown type — registry will log the error

      setNodes((nds) => nds.concat(newNode));
      notifyChange();
    },
    [reactFlowInstance, setNodes, notifyChange]
  );

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  // ── Node selection → show properties panel ───────────────────────────────
  const onNodeClick = useCallback((_, node) => {
    setSelectedNode(node);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  // ── Delete selected elements (keyboard Delete/Backspace) ─────────────────
  const onKeyDown = useCallback(
    (event) => {
      if (event.key === 'Delete' || event.key === 'Backspace') {
        // Only delete if no input/textarea is focused
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

        setNodes((nds) => {
          const remaining = nds.filter((n) => !n.selected);
          if (remaining.length !== nds.length) {
            notifyChange();
            // Purge any edge that lost a connected node — React Flow may not
            // auto-select edges when only the node is selected, so we run
            // filterEdges to guarantee graph integrity after every deletion.
            setEdges((eds) => filterEdges(remaining, eds));
          }
          return remaining;
        });
        setSelectedNode(null);
      }
    },
    [setNodes, setEdges, notifyChange]
  );

  // ── Delete selected node via toolbar ────────────────────────────────────
  const deleteSelectedNode = useCallback(() => {
    if (!selectedNode) return;
    setNodes((nds) => {
      const remaining = nds.filter((n) => n.id !== selectedNode.id);
      // Run filterEdges so all edges connected to the removed node are
      // purged in the same state update, maintaining graph integrity.
      setEdges((eds) => filterEdges(remaining, eds));
      return remaining;
    });
    setSelectedNode(null);
    notifyChange();
  }, [selectedNode, setNodes, setEdges, notifyChange]);

  // ── Update node data from properties panel ───────────────────────────────
  const onNodeDataChange = useCallback(
    (nodeId, newData) => {
      setNodes((nds) =>
        nds.map((n) => (n.id === nodeId ? { ...n, data: newData } : n))
      );
      // Also update selectedNode state so panel re-renders
      setSelectedNode((prev) =>
        prev && prev.id === nodeId ? { ...prev, data: newData } : prev
      );
      notifyChange();
    },
    [setNodes, notifyChange]
  );

  // ── Wrap onNodesChange/onEdgesChange to trigger onChange ─────────────────
  const handleNodesChange = useCallback(
    (changes) => {
      onNodesChange(changes);
      const hasPositionChange = changes.some((c) => c.type === 'position' && c.dragging === false);
      if (hasPositionChange) notifyChange();
    },
    [onNodesChange, notifyChange]
  );

  const handleEdgesChange = useCallback(
    (changes) => {
      onEdgesChange(changes);
      const hasRemove = changes.some((c) => c.type === 'remove');
      if (hasRemove) notifyChange();
    },
    [onEdgesChange, notifyChange]
  );

  return (
    <div
      className="flex flex-1 h-full min-h-0 overflow-hidden"
      onKeyDown={onKeyDown}
      tabIndex={-1}>
      {/* ── Left palette — driven by NODE_DEFINITIONS from nodeRegistry.js ── */}
      <div className="w-56 flex-shrink-0 bg-gray-50 border-r border-gray-200 p-3 flex flex-col gap-2 overflow-y-auto">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1 mb-1">
          Node Palette
        </p>
        <p className="text-[10px] text-gray-400 px-1 -mt-1 mb-2">
          Drag onto canvas ↓
        </p>

        {NODE_DEFINITIONS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.type}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/reactflow-nodetype', item.type);
                e.dataTransfer.effectAllowed = 'move';
              }}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-xl border-2 ${item.border}
                bg-white cursor-grab active:cursor-grabbing
                hover:shadow-md transition-all select-none
              `}
            >
              <div
                className={`w-8 h-8 rounded-lg bg-gradient-to-br ${item.gradient} flex items-center justify-center flex-shrink-0`}
              >
                <Icon className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-800">{item.label}</p>
                <p className="text-[10px] text-gray-400">{item.description}</p>
              </div>
            </div>
          );
        })}

        {/* Help tip */}
        <div className="mt-auto rounded-xl bg-blue-50 border border-blue-100 p-3">
          <p className="text-[10px] text-blue-500 leading-relaxed font-medium">
            💡 Tips
          </p>
          <ul className="text-[10px] text-blue-400 mt-1 space-y-1 list-disc list-inside leading-relaxed">
            <li>Drag nodes to canvas</li>
            <li>Click node to edit</li>
            <li>Connect node handles</li>
            <li>Delete key removes selected</li>
          </ul>
        </div>
      </div>

      {/* ── Canvas area ──────────────────────────────────────────────────── */}
      <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden" ref={reactFlowWrapper}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={onConnect}
          onInit={setReactFlowInstance}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          nodeTypes={NODE_TYPES_MAP}
          defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          deleteKeyCode={null} /* We handle delete ourselves */
          proOptions={{ hideAttribution: true }}
          className="bg-gray-50"
        >
          <Background color="#e2e8f0" gap={16} size={1} />
          <Controls showInteractive={false} className="rounded-xl shadow-md" />
          <MiniMap
            nodeColor={(n) => getNodeDefinition(n.type)?.color || '#94a3b8'}
            className="rounded-xl shadow-md"
            maskColor="rgba(148,163,184,0.1)"
          />

          {/* Delete toolbar (appears when a node is selected) */}
          {selectedNode && (
            <Panel position="top-right">
              <button
                onClick={deleteSelectedNode}
                className="flex items-center gap-1.5 px-3 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-xl shadow-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Node
              </button>
            </Panel>
          )}

          {/* Empty state hint */}
          {nodes.length === 0 && (
            <Panel position="top-center">
              <div className="bg-white border border-dashed border-gray-300 rounded-2xl px-8 py-6 text-center shadow-sm mt-16">
                <div className="text-3xl mb-2">⬅</div>
                <p className="text-sm font-semibold text-gray-600">
                  Drag a node from the palette to get started
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Start → Prompt / API Request → Output
                </p>
              </div>
            </Panel>
          )}
        </ReactFlow>

        {/* ── Properties panel ──────────────────────────────────────────── */}
        {selectedNode && (
          <NodePropertiesPanel
            node={selectedNode}
            onChange={onNodeDataChange}
            onClose={() => setSelectedNode(null)}
          />
        )}
      </div>
    </div>
  );
});

export default WorkflowBuilder;
