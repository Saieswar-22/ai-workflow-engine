"""
schemas/plan.py
===============
Pydantic response models for the POST /workflows/{id}/plan endpoint.

These models are the API contract — they are completely independent of
the internal engine dataclasses (engine/planner/execution_plan.py).
Keeping them separate lets the engine evolve without breaking the API
surface and vice-versa.
"""
from __future__ import annotations

from typing import Any, Dict, List

from pydantic import BaseModel


class ExecutionStepSchema(BaseModel):
    """One ordered step in the generated execution plan."""

    order: int
    node_id: str
    type: str
    label: str = ""
    data: Dict[str, Any] = {}

    model_config = {"from_attributes": True}


class GraphStatsSchema(BaseModel):
    """Aggregate statistics about the workflow graph."""

    node_count: int
    edge_count: int
    node_types: Dict[str, int] = {}

    model_config = {"from_attributes": True}


class WorkflowPlanResponse(BaseModel):
    """
    Full response returned by POST /workflows/{id}/plan.

    Fields
    ------
    workflow_id : Database ID of the planned workflow.
    is_valid    : True when the graph passed all validation rules.
    errors      : List of blocking validation error messages.
                  Non-empty means is_valid=False and steps=[].
    warnings    : List of non-blocking observations.
    stats       : Graph statistics (always present, even for invalid graphs).
    steps       : Ordered execution steps. Empty when is_valid=False.
    """

    workflow_id: int
    is_valid: bool
    errors: List[str] = []
    warnings: List[str] = []
    stats: GraphStatsSchema
    steps: List[ExecutionStepSchema] = []

    model_config = {"from_attributes": True}
