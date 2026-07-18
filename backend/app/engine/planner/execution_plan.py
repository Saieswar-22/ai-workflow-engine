"""
engine/planner/execution_plan.py
=================================
Dataclasses that represent a generated execution plan.

These are internal objects — they are converted to Pydantic response
models (schemas/plan.py) at the API boundary.

Keeping internal dataclasses separate from Pydantic models ensures the
engine remains independent of FastAPI and can be tested in isolation.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List


@dataclass
class ExecutionStep:
    """
    One ordered step in the execution plan.

    Attributes
    ----------
    order   : 1-based position in the execution sequence.
    node_id : React Flow node ID (e.g. "node-1").
    type    : Node type key from the registry (e.g. "start", "prompt").
    label   : Human-readable label from node.data, may be empty.
    data    : Full node data dict — all future-ready fields are preserved.
    """
    order: int
    node_id: str
    type: str
    label: str = ""
    data: Dict[str, Any] = field(default_factory=dict)


@dataclass
class ExecutionPlan:
    """
    The complete output of the WorkflowPlanner.

    Attributes
    ----------
    workflow_id : Database primary key of the planned workflow.
    is_valid    : True only when validation produced zero errors.
    errors      : Blocking validation errors (non-empty ⇒ is_valid=False).
    warnings    : Non-blocking observations (e.g. orphan node warnings).
    stats       : Graph statistics — always computed, even for invalid graphs.
    steps       : Ordered steps — empty when is_valid is False.
    """
    workflow_id: int
    is_valid: bool
    errors: List[str]
    warnings: List[str]
    stats: Dict[str, Any]
    steps: List[ExecutionStep]
