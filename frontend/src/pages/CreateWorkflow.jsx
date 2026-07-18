import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createWorkflow } from '../services/workflows';
import { ArrowLeft, Save, AlertCircle } from 'lucide-react';
import WorkflowBuilder from '../components/workflow/WorkflowBuilder';

export default function CreateWorkflow() {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const navigate = useNavigate();
  const builderRef = useRef(null);

  const handleCanvasChange = () => {
    setHasUnsavedChanges(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Workflow name is required.');
      return;
    }

    // Pull the current canvas state from the builder via ref
    const flowJson = builderRef.current?.getJson() || { nodes: [], edges: [] };

    setLoading(true);
    try {
      await createWorkflow({ workflow_name: name, workflow_json: flowJson });
      setHasUnsavedChanges(false);
      navigate('/dashboard');
    } catch (err) {
      setError('Failed to create workflow. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-900 flex flex-col overflow-hidden">
      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back
          </button>

          <div className="h-5 w-px bg-gray-200 dark:bg-gray-700" />

          {/* Workflow name input inline in header */}
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setHasUnsavedChanges(true);
            }}
            placeholder="Workflow name…"
            className="text-lg font-semibold text-gray-900 dark:text-white bg-transparent border-0 border-b-2 border-transparent focus:border-blue-500 outline-none px-1 py-0.5 w-72 transition-colors"
          />

          {/* Unsaved indicator */}
          {hasUnsavedChanges && (
            <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
              <AlertCircle className="w-3.5 h-3.5" />
              Unsaved changes
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {error && (
            <span className="text-sm text-red-500 dark:text-red-400">{error}</span>
          )}
          <button
            onClick={handleSubmit}
            disabled={loading || !hasUnsavedChanges && name.trim() === ''}
            className="inline-flex items-center px-4 py-2 text-sm font-semibold rounded-xl shadow-sm text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            <Save className="w-4 h-4 mr-2" />
            {loading ? 'Saving…' : 'Save Workflow'}
          </button>
        </div>
      </div>

      {/* ── Builder canvas (fills remaining height) ──────────────────────── */}
      <div className="flex-1 overflow-hidden">
        <WorkflowBuilder
          ref={builderRef}
          initialJson={null}
          onChange={handleCanvasChange}
        />
      </div>
    </div>
  );
}
