import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { PlayCircle } from 'lucide-react';

export default function StartNode({ data, selected }) {
  return (
    <div
      className={`
        relative min-w-[160px] rounded-xl border-2 bg-white shadow-md transition-all
        ${selected
          ? 'border-emerald-500 shadow-emerald-200 shadow-lg'
          : 'border-emerald-300 hover:border-emerald-400 hover:shadow-lg'}
      `}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-t-xl bg-gradient-to-r from-emerald-500 to-green-500">
        <PlayCircle className="w-4 h-4 text-white flex-shrink-0" />
        <span className="text-xs font-bold text-white uppercase tracking-wide">Start</span>
      </div>

      {/* Body */}
      <div className="px-3 py-2">
        <p className="text-xs text-gray-500 leading-tight">
          {data.label || 'Workflow entry point'}
        </p>
      </div>

      {/* Source handle only — Start has no inputs */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          width: 10,
          height: 10,
          background: '#10b981',
          border: '2px solid white',
          bottom: -6,
        }}
      />
    </div>
  );
}
