import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { MessageSquare, ChevronDown } from 'lucide-react';

export default function PromptNode({ data, selected, id }) {
  return (
    <div
      className={`
        relative min-w-[220px] max-w-[280px] rounded-xl border-2 bg-white shadow-md transition-all
        ${selected
          ? 'border-violet-500 shadow-violet-200 shadow-lg'
          : 'border-violet-300 hover:border-violet-400 hover:shadow-lg'}
      `}
    >
      {/* Target handle */}
      <Handle
        type="target"
        position={Position.Top}
        style={{
          width: 10,
          height: 10,
          background: '#8b5cf6',
          border: '2px solid white',
          top: -6,
        }}
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-t-xl bg-gradient-to-r from-violet-500 to-purple-500">
        <MessageSquare className="w-4 h-4 text-white flex-shrink-0" />
        <span className="text-xs font-bold text-white uppercase tracking-wide">Prompt</span>
      </div>

      {/* Body — future-ready fields */}
      <div className="px-3 py-2 space-y-2">
        {/* Prompt textarea */}
        <div>
          <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
            Prompt
          </label>
          <p className="text-xs text-gray-700 leading-snug min-h-[36px] break-words whitespace-pre-wrap">
            {data.prompt
              ? data.prompt.length > 120
                ? data.prompt.slice(0, 120) + '…'
                : data.prompt
              : <span className="italic text-gray-400">No prompt set</span>}
          </p>
        </div>

        {/* Model badge */}
        {data.model && (
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Model:</span>
            <span className="text-[10px] bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded font-medium">
              {data.model}
            </span>
          </div>
        )}

        {/* Temperature badge */}
        {data.temperature !== undefined && data.temperature !== null && (
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Temp:</span>
            <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-medium">
              {data.temperature}
            </span>
          </div>
        )}
      </div>

      {/* Source handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          width: 10,
          height: 10,
          background: '#8b5cf6',
          border: '2px solid white',
          bottom: -6,
        }}
      />
    </div>
  );
}
