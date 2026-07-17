import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { Globe } from 'lucide-react';

const METHOD_COLORS = {
  GET: 'bg-blue-100 text-blue-700',
  POST: 'bg-green-100 text-green-700',
  PUT: 'bg-yellow-100 text-yellow-700',
  PATCH: 'bg-orange-100 text-orange-700',
  DELETE: 'bg-red-100 text-red-700',
};

export default function ApiRequestNode({ data, selected }) {
  const method = data.method || 'GET';
  const methodColor = METHOD_COLORS[method] || 'bg-gray-100 text-gray-700';

  return (
    <div
      className={`
        relative min-w-[220px] max-w-[280px] rounded-xl border-2 bg-white shadow-md transition-all
        ${selected
          ? 'border-sky-500 shadow-sky-200 shadow-lg'
          : 'border-sky-300 hover:border-sky-400 hover:shadow-lg'}
      `}
    >
      {/* Target handle */}
      <Handle
        type="target"
        position={Position.Top}
        style={{
          width: 10,
          height: 10,
          background: '#0ea5e9',
          border: '2px solid white',
          top: -6,
        }}
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-t-xl bg-gradient-to-r from-sky-500 to-blue-500">
        <Globe className="w-4 h-4 text-white flex-shrink-0" />
        <span className="text-xs font-bold text-white uppercase tracking-wide">API Request</span>
      </div>

      {/* Body */}
      <div className="px-3 py-2 space-y-2">
        {/* Method + URL */}
        <div className="flex items-start gap-2">
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 mt-0.5 ${methodColor}`}>
            {method}
          </span>
          <p className="text-xs text-gray-700 leading-snug break-all">
            {data.url
              ? data.url.length > 50
                ? data.url.slice(0, 50) + '…'
                : data.url
              : <span className="italic text-gray-400">No URL set</span>}
          </p>
        </div>

        {/* Headers summary */}
        {data.headers && Object.keys(data.headers).length > 0 && (
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Headers:</span>
            <span className="text-[10px] bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded font-medium">
              {Object.keys(data.headers).length} set
            </span>
          </div>
        )}

        {/* Body indicator */}
        {data.body && (
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Body:</span>
            <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium truncate max-w-[140px]">
              {typeof data.body === 'string' ? data.body.slice(0, 30) : JSON.stringify(data.body).slice(0, 30)}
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
          background: '#0ea5e9',
          border: '2px solid white',
          bottom: -6,
        }}
      />
    </div>
  );
}
