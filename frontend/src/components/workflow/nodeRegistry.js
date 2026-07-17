/**
 * nodeRegistry.js
 *
 * Central source of truth for every workflow node type.
 *
 * HOW TO ADD A NEW NODE TYPE (e.g. "Gmail"):
 *   1. Create  src/components/workflow/nodes/GmailNode.jsx
 *   2. Add an entry to NODE_DEFINITIONS below
 *   3. Add the component to NODE_TYPES_MAP below
 *   That's it — the palette, canvas, minimap and factory all update automatically.
 *
 * DO NOT hardcode node types anywhere else in the codebase.
 */

import { PlayCircle, MessageSquare, Globe, CheckCircle2 } from 'lucide-react';

import StartNode      from './nodes/StartNode';
import PromptNode     from './nodes/PromptNode';
import ApiRequestNode from './nodes/ApiRequestNode';
import OutputNode     from './nodes/OutputNode';

// ─── 1. Node definitions ─────────────────────────────────────────────────────
//
// Each entry describes ONE node type available in the builder palette.
//
// Fields
//   type        – React Flow node type key (must match NODE_TYPES_MAP key)
//   label       – Human-readable name shown in the palette and properties panel
//   description – Short subtitle shown in the palette card
//   category    – Logical grouping ('control' | 'ai' | 'integration' | 'io')
//   icon        – Lucide icon component
//   gradient    – Tailwind gradient classes used for node header + palette icon
//   border      – Tailwind border color class used for the node card
//   color       – Hex color used for the React Flow MiniMap
//   defaultData – Initial data shape placed on the node when it is first created.
//                 Keep ALL future-ready fields here (empty strings / sensible defaults).
//
export const NODE_DEFINITIONS = [
  {
    type:        'start',
    label:       'Start',
    description: 'Workflow entry point',
    category:    'control',
    icon:        PlayCircle,
    gradient:    'from-emerald-500 to-green-500',
    border:      'border-emerald-300',
    color:       '#10b981',
    defaultData: {
      label: 'Workflow entry point',
    },
  },

  {
    type:        'prompt',
    label:       'Prompt',
    description: 'LLM prompt step',
    category:    'ai',
    icon:        MessageSquare,
    gradient:    'from-violet-500 to-purple-500',
    border:      'border-violet-300',
    color:       '#8b5cf6',
    defaultData: {
      label:       '',
      prompt:      '',
      model:       'gpt-4o',
      temperature: 0.7,
    },
  },

  {
    type:        'apiRequest',
    label:       'API Request',
    description: 'HTTP call',
    category:    'integration',
    icon:        Globe,
    gradient:    'from-sky-500 to-blue-500',
    border:      'border-sky-300',
    color:       '#0ea5e9',
    defaultData: {
      label:   '',
      method:  'GET',
      url:     '',
      headers: {},
      body:    '',
    },
  },

  {
    type:        'output',
    label:       'Output',
    description: 'Workflow result / end',
    category:    'io',
    icon:        CheckCircle2,
    gradient:    'from-amber-500 to-orange-500',
    border:      'border-amber-300',
    color:       '#f59e0b',
    defaultData: {
      label:  'Workflow result / end',
      format: 'json',
    },
  },
];

// ─── 2. React Flow nodeTypes map ─────────────────────────────────────────────
//
// Passed directly to <ReactFlow nodeTypes={NODE_TYPES_MAP} />.
// Add new entries here alongside NODE_DEFINITIONS when introducing new nodes.
//
export const NODE_TYPES_MAP = {
  start:      StartNode,
  prompt:     PromptNode,
  apiRequest: ApiRequestNode,
  output:     OutputNode,
};

// ─── 3. Look-up helper ───────────────────────────────────────────────────────
//
// Returns the definition object for a given type string.
// Returns undefined if the type is not registered.
//
export function getNodeDefinition(type) {
  return NODE_DEFINITIONS.find((d) => d.type === type);
}

// ─── 4. Node factory ─────────────────────────────────────────────────────────
//
// Module-level counter guarantees unique IDs within a browser session.
// Call resetNodeCounter() after loading an existing workflow so the counter
// starts safely above the highest existing node id.
//
let _idCounter = 1;

/**
 * createNode(type, position)
 *
 * Creates a new React Flow node object ready to be added to the canvas.
 *
 * @param {string} type      – A registered node type key (e.g. 'prompt')
 * @param {{ x: number, y: number }} position – Canvas coordinates
 * @returns {object}         – React Flow node object
 */
export function createNode(type, position = { x: 100, y: 100 }) {
  const def = getNodeDefinition(type);
  if (!def) {
    console.error(`[nodeRegistry] Unknown node type: "${type}"`);
    return null;
  }

  return {
    id:       `node-${_idCounter++}`,
    type,
    position: { ...position },
    data:     { ...def.defaultData },
  };
}

/**
 * resetNodeCounter(minId)
 *
 * Call this after loading a saved workflow so the counter never
 * collides with existing node IDs.
 *
 * @param {number} minId – The counter will be set to max(current, minId)
 */
export function resetNodeCounter(minId = 1) {
  if (minId > _idCounter) _idCounter = minId;
}
