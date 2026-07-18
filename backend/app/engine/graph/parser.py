"""
engine/graph/parser.py
======================
Parses raw workflow_json into typed internal graph objects.

This module knows nothing about execution, planning, or the database.
Its only job is to turn a raw dict into a clean, traversable structure.

React Flow format expected
--------------------------
{
    "nodes": [
        { "id": "node-1", "type": "start", "position": {...}, "data": {...} },
        ...
    ],
    "edges": [
        { "id": "edge-123", "source": "node-1", "target": "node-2" },
        ...
    ]
}
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List


# ─── Node ─────────────────────────────────────────────────────────────────────

@dataclass
class FlowNode:
    """Internal representation of one React Flow node."""

    id: str
    type: str
    data: Dict[str, Any] = field(default_factory=dict)

    @classmethod
    def from_dict(cls, raw: Dict[str, Any]) -> "FlowNode":
        return cls(
            id=str(raw.get("id") or "").strip(),
            type=str(raw.get("type") or "unknown").strip(),
            data=raw.get("data") or {},
        )


# ─── Edge ─────────────────────────────────────────────────────────────────────

@dataclass
class FlowEdge:
    """Internal representation of one React Flow edge."""

    id: str
    source: str
    target: str

    @classmethod
    def from_dict(cls, raw: Dict[str, Any]) -> "FlowEdge":
        return cls(
            id=str(raw.get("id") or "").strip(),
            source=str(raw.get("source") or "").strip(),
            target=str(raw.get("target") or "").strip(),
        )


# ─── Graph ────────────────────────────────────────────────────────────────────

@dataclass
class WorkflowGraph:
    """
    A parsed, queryable workflow graph.

    Attributes
    ----------
    nodes       : All parsed FlowNode objects.
    edges       : All parsed FlowEdge objects.
    node_map    : { node_id → FlowNode } for O(1) look-up.
    adj         : Adjacency list { source_id → [target_id, ...] }.
    in_degree   : { node_id → number_of_incoming_edges }.
    """

    nodes: List[FlowNode]
    edges: List[FlowEdge]

    # Computed on __post_init__; not supplied by callers.
    node_map: Dict[str, FlowNode] = field(default_factory=dict, init=False)
    adj: Dict[str, List[str]] = field(default_factory=dict, init=False)
    in_degree: Dict[str, int] = field(default_factory=dict, init=False)

    def __post_init__(self) -> None:
        # Build node map and initialise adjacency structures
        for node in self.nodes:
            self.node_map[node.id] = node
            self.adj[node.id] = []
            self.in_degree[node.id] = 0

        # Populate adjacency list and in-degree from edges
        for edge in self.edges:
            if edge.source in self.adj:
                self.adj[edge.source].append(edge.target)
            if edge.target in self.in_degree:
                self.in_degree[edge.target] += 1

    # ── Factory ───────────────────────────────────────────────────────────────

    @classmethod
    def parse(cls, workflow_json: Dict[str, Any]) -> "WorkflowGraph":
        """
        Build a WorkflowGraph from the raw ``workflow_json`` dict.

        Handles None, empty, or partially-malformed input gracefully.
        Validation errors are the responsibility of GraphValidator, not this
        method — so all conversion errors are swallowed and result in an
        empty/incomplete graph that the validator will then flag.
        """
        raw_nodes: List[Dict] = workflow_json.get("nodes") or []
        raw_edges: List[Dict] = workflow_json.get("edges") or []

        nodes = [
            FlowNode.from_dict(n)
            for n in raw_nodes
            if isinstance(n, dict) and n.get("id")
        ]
        edges = [
            FlowEdge.from_dict(e)
            for e in raw_edges
            if isinstance(e, dict)
        ]

        return cls(nodes=nodes, edges=edges)
