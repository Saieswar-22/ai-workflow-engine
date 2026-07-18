"""
engine/planner/planner.py
==========================
WorkflowPlanner — the top-level planning orchestrator.

Pipeline
--------
1. Parse  workflow_json → WorkflowGraph   (graph/parser.py)
2. Stats  compute graph statistics        (always, even for invalid graphs)
3. Validate graph                         (graph/validator.py)
4. Traverse (only on valid graphs)        (graph/traversal.py)
5. Assemble ExecutionPlan                 (planner/execution_plan.py)

The planner:
- Does NOT execute nodes.
- Does NOT write to the database.
- Does NOT call any external API, LLM, or browser.
- Is completely stateless — safe to instantiate per-request.
"""
from __future__ import annotations

from typing import Any, Dict, List

from app.engine.graph.parser import WorkflowGraph
from app.engine.graph.validator import GraphValidator
from app.engine.graph.traversal import GraphTraversal
from app.engine.planner.execution_plan import ExecutionPlan, ExecutionStep


class WorkflowPlanner:
    """
    Stateless planner — safe to create once at module level or per-request.

    Usage
    -----
    ::

        planner = WorkflowPlanner()
        plan = planner.plan(workflow_id=42, workflow_json={...})

        if plan.is_valid:
            for step in plan.steps:
                print(step.order, step.type, step.node_id)
        else:
            for err in plan.errors:
                print(err)
    """

    def __init__(self) -> None:
        self._validator = GraphValidator()
        self._traversal = GraphTraversal()

    # ── Public API ────────────────────────────────────────────────────────────

    def plan(
        self,
        workflow_id: int,
        workflow_json: Dict[str, Any],
    ) -> ExecutionPlan:
        """
        Generate an execution plan for the given workflow.

        Parameters
        ----------
        workflow_id   : Database ID of the workflow (included in the response).
        workflow_json : The raw workflow_json dict stored in the Workflow model.

        Returns
        -------
        ExecutionPlan
            Always returns a plan object — never raises. Callers inspect
            ``plan.is_valid`` to determine whether planning succeeded.
        """
        # 1 ── Parse
        graph = WorkflowGraph.parse(workflow_json or {})

        # 2 ── Stats (computed regardless of validity)
        stats = self._compute_stats(graph)

        # 3 ── Validate
        validation = self._validator.validate(graph)

        if not validation.is_valid:
            return ExecutionPlan(
                workflow_id=workflow_id,
                is_valid=False,
                errors=validation.errors,
                warnings=validation.warnings,
                stats=stats,
                steps=[],
            )

        # 4 ── Traverse (BFS topological order)
        ordered_nodes = self._traversal.topological_order(graph)

        # 5 ── Build steps
        steps: List[ExecutionStep] = [
            ExecutionStep(
                order=index + 1,
                node_id=node.id,
                type=node.type,
                label=node.data.get("label", ""),
                data=node.data,
            )
            for index, node in enumerate(ordered_nodes)
        ]

        return ExecutionPlan(
            workflow_id=workflow_id,
            is_valid=True,
            errors=[],
            warnings=validation.warnings,
            stats=stats,
            steps=steps,
        )

    # ── Private helpers ───────────────────────────────────────────────────────

    def _compute_stats(self, graph: WorkflowGraph) -> Dict[str, Any]:
        """Compute graph statistics — always called, even on invalid graphs."""
        type_counts: Dict[str, int] = {}
        for node in graph.nodes:
            type_counts[node.type] = type_counts.get(node.type, 0) + 1

        return {
            "node_count": len(graph.nodes),
            "edge_count": len(graph.edges),
            "node_types": type_counts,
        }
