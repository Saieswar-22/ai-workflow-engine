import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getWorkflow, executeWorkflow, updateWorkflow, planWorkflow } from '../services/workflows';
import {
  ArrowLeft,
  Play,
  Clock,
  Activity,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  XCircle,
  Loader2,
  Save,
  AlertCircle,
  ListOrdered,
  AlertTriangle,
} from 'lucide-react';
import WorkflowBuilder from '../components/workflow/WorkflowBuilder';

export default function WorkflowDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const builderRef = useRef(null);

  const [workflow, setWorkflow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [executing, setExecuting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedExecs, setExpandedExecs] = useState({});
  const [success, setSuccess] = useState('');
  const [execError, setExecError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // ── Plan state ─────────────────────────────────────────────────────────────
  const [plan, setPlan] = useState(null);
  const [planning, setPlanning] = useState(false);
  const [planError, setPlanError] = useState('');
  const [showPlan, setShowPlan] = useState(false);

  // Track whether the builder has been initialised with data (to avoid
  // triggering onChange during the initial load).
  const [builderReady, setBuilderReady] = useState(false);

  const toggleExpanded = (execId) => {
    setExpandedExecs((prev) => ({ ...prev, [execId]: !prev[execId] }));
  };

  useEffect(() => {
    fetchWorkflow();
  }, [id]);

  const fetchWorkflow = async () => {
    setBuilderReady(false);
    try {
      const data = await getWorkflow(id);
      setWorkflow(data);
      // Small delay so the builder mounts and loads initial data before we
      // start tracking changes
      setTimeout(() => setBuilderReady(true), 300);
    } catch (err) {
      setError('Failed to load workflow details');
    } finally {
      setLoading(false);
    }
  };

  const handleCanvasChange = () => {
    if (builderReady) {
      setHasUnsavedChanges(true);
    }
  };

  // ── Save canvas changes to backend ──────────────────────────────────────
  const handleSave = async () => {
    if (!builderRef.current) return;
    setSaving(true);
    setSaveError('');
    try {
      const flowJson = builderRef.current.getJson();
      await updateWorkflow(id, {
        workflow_name: workflow.workflow_name,
        workflow_json: flowJson,
      });
      setHasUnsavedChanges(false);
      setSuccess('Workflow saved successfully!');
      setTimeout(() => setSuccess(''), 3500);
      // Refresh to keep local state in sync
      const updated = await getWorkflow(id);
      setWorkflow(updated);
    } catch (err) {
      setSaveError('Failed to save workflow.');
      setTimeout(() => setSaveError(''), 4000);
    } finally {
      setSaving(false);
    }
  };

  // ── Generate execution plan ──────────────────────────────────────────────
  const handlePlan = async () => {
    setPlanning(true);
    setPlanError('');
    setPlan(null);
    try {
      const result = await planWorkflow(id);
      setPlan(result);
      setShowPlan(true);
    } catch (err) {
      setPlanError('Failed to generate plan. Is the backend running?');
      setTimeout(() => setPlanError(''), 5000);
    } finally {
      setPlanning(false);
    }
  };

  // ── Execute workflow ─────────────────────────────────────────────────────
  const handleExecute = async () => {
    setExecuting(true);
    setSuccess('');
    setExecError('');
    try {
      await executeWorkflow(id);
      await fetchWorkflow();
      setSuccess('Workflow executed successfully!');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setExecError('Failed to execute workflow');
      setTimeout(() => setExecError(''), 4000);
    } finally {
      setExecuting(false);
    }
  };

  // ── Loading / error states ───────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading workflow…</p>
        </div>
      </div>
    );
  }

  if (error || !workflow) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <p className="text-red-500">{error || 'Workflow not found'}</p>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-900 flex flex-col overflow-hidden">

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Dashboard
          </button>

          <div className="h-5 w-px bg-gray-200 dark:bg-gray-700" />

          <h1 className="text-base font-bold text-gray-900 dark:text-white truncate max-w-xs">
            {workflow.workflow_name}
          </h1>

          {hasUnsavedChanges && (
            <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
              <AlertCircle className="w-3.5 h-3.5" />
              Unsaved changes
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Inline toast messages */}
          {success && (
            <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400 font-medium">
              <CheckCircle className="w-3.5 h-3.5" />
              {success}
            </span>
          )}
          {(execError || saveError || planError) && (
            <span className="flex items-center gap-1 text-xs text-red-500 font-medium">
              <XCircle className="w-3.5 h-3.5" />
              {execError || saveError || planError}
            </span>
          )}

          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={saving || !hasUnsavedChanges}
            className="inline-flex items-center px-3 py-1.5 text-sm font-semibold rounded-lg shadow-sm text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            <Save className="w-3.5 h-3.5 mr-1.5" />
            {saving ? 'Saving…' : 'Save'}
          </button>

          {/* Generate Plan */}
          <button
            onClick={handlePlan}
            disabled={planning}
            className="inline-flex items-center px-3 py-1.5 text-sm font-semibold rounded-lg shadow-sm text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
          >
            <ListOrdered className="w-3.5 h-3.5 mr-1.5" />
            {planning ? 'Planning…' : 'Generate Plan'}
          </button>

          {/* Run workflow */}
          <button
            onClick={handleExecute}
            disabled={executing}
            className="inline-flex items-center px-3 py-1.5 text-sm font-semibold rounded-lg shadow-sm text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
          >
            <Play className="w-3.5 h-3.5 mr-1.5" />
            {executing ? 'Running…' : 'Run'}
          </button>
        </div>
      </div>

      {/* ── Main body (canvas + sidebar) ────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Visual canvas ───────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 overflow-hidden">
          <WorkflowBuilder
            ref={builderRef}
            initialJson={workflow.workflow_json}
            onChange={handleCanvasChange}
          />
        </div>

        {/* ── Right sidebar — metadata + execution history ─────────────── */}
        <div className="w-80 flex-shrink-0 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden">

          {/* Metadata card */}
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-blue-500" />
              Metadata
            </h3>
            <div className="space-y-2">
              <div>
                <p className="text-xs text-gray-400 dark:text-gray-500">Created</p>
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3 text-gray-400" />
                  {new Date(workflow.created_at).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 dark:text-gray-500">Last Updated</p>
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3 text-gray-400" />
                  {new Date(workflow.updated_at).toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* ── Execution Plan Preview ──────────────────────────────────── */}
          {showPlan && plan && (
            <div className="border-b border-gray-100 dark:border-gray-700">
              {/* Panel header */}
              <div className="px-5 py-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                  <ListOrdered className="w-4 h-4 text-violet-500" />
                  Execution Plan
                </h3>
                <button
                  onClick={() => setShowPlan(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-xs"
                >
                  ✕
                </button>
              </div>

              <div className="px-4 pb-4 space-y-3">

                {/* Stats row */}
                <div className="flex gap-2 flex-wrap">
                  <span className="text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full font-medium">
                    {plan.stats.node_count} nodes
                  </span>
                  <span className="text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full font-medium">
                    {plan.stats.edge_count} edges
                  </span>
                  {plan.is_valid
                    ? <span className="text-[10px] bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                        <CheckCircle className="w-2.5 h-2.5" /> Valid
                      </span>
                    : <span className="text-[10px] bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                        <XCircle className="w-2.5 h-2.5" /> Invalid
                      </span>
                  }
                </div>

                {/* Validation errors */}
                {plan.errors.length > 0 && (
                  <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-2.5 space-y-1">
                    <p className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wide">Errors</p>
                    {plan.errors.map((err, i) => (
                      <p key={i} className="text-[10px] text-red-600 dark:text-red-400 leading-relaxed flex gap-1">
                        <XCircle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                        {err}
                      </p>
                    ))}
                  </div>
                )}

                {/* Warnings */}
                {plan.warnings.length > 0 && (
                  <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-2.5 space-y-1">
                    <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wide">Warnings</p>
                    {plan.warnings.map((w, i) => (
                      <p key={i} className="text-[10px] text-amber-600 dark:text-amber-400 leading-relaxed flex gap-1">
                        <AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                        {w}
                      </p>
                    ))}
                  </div>
                )}

                {/* Execution steps */}
                {plan.steps.length > 0 && (
                  <div className="space-y-1.5">
                    {plan.steps.map((step) => {
                      const typeColors = {
                        start:      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
                        prompt:     'bg-violet-100  text-violet-700  dark:bg-violet-900/30  dark:text-violet-400',
                        apiRequest: 'bg-sky-100     text-sky-700     dark:bg-sky-900/30     dark:text-sky-400',
                        output:     'bg-amber-100   text-amber-700   dark:bg-amber-900/30   dark:text-amber-400',
                      };
                      const colorClass = typeColors[step.type] || 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';

                      return (
                        <div
                          key={step.order}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-700"
                        >
                          <span className="w-5 h-5 flex-shrink-0 rounded-full bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-400 text-[10px] font-bold flex items-center justify-center">
                            {step.order}
                          </span>
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded flex-shrink-0 ${colorClass}`}>
                            {step.type}
                          </span>
                          <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                            {step.label || step.node_id}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* No steps (invalid graph) */}
                {plan.steps.length === 0 && plan.is_valid && (
                  <p className="text-[10px] text-gray-400 italic">No steps — add nodes to your workflow.</p>
                )}
              </div>
            </div>
          )}

          {/* Execution History */}
          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                Execution History
              </h3>
              {workflow.executions?.length > 0 && (
                <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full font-medium">
                  {workflow.executions.length} runs
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {!workflow.executions || workflow.executions.length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
                  <Clock className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                  <p className="text-xs text-gray-400 dark:text-gray-500">No executions yet.</p>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                    Click "Run" to trigger one.
                  </p>
                </div>
              ) : (
                [...workflow.executions]
                  .sort((a, b) => b.id - a.id)
                  .map((exec) => {
                    const isExpanded = !!expandedExecs[exec.id];
                    const hasLogs = exec.logs && exec.logs.length > 0;

                    let statusBg = 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
                    let StatusIcon = Clock;

                    if (exec.execution_status === 'completed') {
                      statusBg = 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
                      StatusIcon = CheckCircle;
                    } else if (exec.execution_status === 'failed') {
                      statusBg = 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
                      StatusIcon = XCircle;
                    } else if (exec.execution_status === 'running') {
                      statusBg = 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
                      StatusIcon = Loader2;
                    }

                    return (
                      <div
                        key={exec.id}
                        className="border border-gray-100 dark:border-gray-700 rounded-xl overflow-hidden bg-gray-50/50 dark:bg-gray-800/50 transition-all hover:border-gray-200 dark:hover:border-gray-600"
                      >
                        <div
                          onClick={() => hasLogs && toggleExpanded(exec.id)}
                          className={`px-3 py-2.5 flex items-center justify-between ${
                            hasLogs ? 'cursor-pointer hover:bg-gray-100/50 dark:hover:bg-gray-700/50' : ''
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-gray-800 dark:text-white">
                                Run #{exec.id}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${statusBg}`}
                              >
                                <StatusIcon
                                  className={`w-3 h-3 ${
                                    exec.execution_status === 'running' ? 'animate-spin' : ''
                                  }`}
                                />
                                {exec.execution_status}
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate">
                              {new Date(exec.started_at).toLocaleString()}
                            </p>
                          </div>

                          {hasLogs && (
                            <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 flex-shrink-0 ml-2">
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>

                        {isExpanded && hasLogs && (
                          <div className="border-t border-gray-100 dark:border-gray-700 bg-gray-950 p-3 font-mono text-[10px] text-gray-300 max-h-40 overflow-y-auto">
                            {exec.logs.map((log, idx) => (
                              <div
                                key={idx}
                                className="py-0.5 border-b border-gray-900 last:border-b-0 leading-relaxed"
                              >
                                <span className="text-gray-500 mr-2">
                                  [{new Date(exec.completed_at || exec.started_at).toLocaleTimeString()}]
                                </span>
                                <span
                                  className={
                                    exec.execution_status === 'failed'
                                      ? 'text-red-400'
                                      : 'text-green-400'
                                  }
                                >
                                  {log.message || JSON.stringify(log)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
