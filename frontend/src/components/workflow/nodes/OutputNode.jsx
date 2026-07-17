import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { CheckCircle2 } from 'lucide-react';

export default function OutputNode({ data, selected }) {
  return (
    <div
      className={`
        relative min-w-[160px] rounded-xl border-2 bg-white shadow-md transition-all
        ${selected
          ? 'border-amber-500 shadow-amber-200 shadow-lg'
          : 'border-amber-300 hover:border-amber-400 hover:shadow-lg'}
      `}
    >
      {/* Target handle only — Output has no source */}
      <Handle
        type="target"
        position={Position.Top}
        style={{
          width: 10,
          height: 10,
          background: '#f59e0b',
          border: '2px solid white',
          top: -6,
        }}
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-t-xl bg-gradient-to-r from-amber-500 to-orange-500">
        <CheckCircle2 className="w-4 h-4 text-white flex-shrink-0" />
        <span className="text-xs font-bold text-white uppercase tracking-wide">Output</span>
      </div>

      {/* Body */}
      <div className="px-3 py-2">
        <p className="text-xs text-gray-500 leading-tight">
          {data.label || 'Workflow result / end'}
        </p>

        {/* Output format indicator */}
        {data.format && (
          <div className="mt-1.5">
            <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">
              {data.format}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
