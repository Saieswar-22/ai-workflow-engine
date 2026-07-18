"""
engine/graph/validator.py
=========================
Validates a WorkflowGraph against a set of structural rules.

Rules
-----
1.  Graph is not empty.
2.  No duplicate node IDs.
3.  Exactly one Start node.
4.  All edge source/target IDs reference existing nodes.
5.  No orphan nodes (nodes with zero edges — neither incoming nor outgoing).
6.  All nodes reachable from the Start node (connectivity check via BFS).
7.  No cycles (Kahn's algorithm — a DAG is required for ordered execution).

Errors     → block planning (is_valid = False).
Warnings   → reported but do not block planning.

Cycle check is skipped if structural edge reference errors exist.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Set

from app.engine.graph.parser import WorkflowGraph


# ─── Validation result ────────────────────────────────────────────────────────

@dataclass
class ValidationResult:
    is_valid: bool = True
    errors: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)

    def add_error(self, msg: str) -> None:
        self.errors.append(msg)
        self.is_valid = False

    def add_warning(self, msg: str) -> None:
        self.warnings.append(msg)


# ─── Validator ────────────────────────────────────────────────────────────────

class GraphValidator:
    """
    Stateless validator — create once, call ``validate()`` many times.

    Each private method handles one rule and appends to a shared
    ValidationResult, keeping rules isolated and individually testable.
    """

    START_TYPE: str = "start"

    # ── Public API ────────────────────────────────────────────────────────────

    def validate(self, graph: WorkflowGraph) -> ValidationResult:
        result = ValidationResult()

        # Rule 1: empty graph short-circuits all further checks
        self._check_empty(graph, result)
        if not result.is_valid:
            return result

        # Rules 2-6
        self._check_duplicate_ids(graph, result)
        self._check_start_node(graph, result)

        # Rule 4: track whether any edge references are invalid.  Cycle
        # detection is skipped when dangling references exist because Kahn's
        # algorithm cannot run safely on a structurally broken graph.
        errors_before = len(result.errors)
        self._check_edge_references(graph, result)
        has_edge_reference_errors = len(result.errors) > errors_before

        self._check_orphan_nodes(graph, result)
        self._check_connectivity(graph, result)

        # Rule 7: only run when all edge endpoints are known nodes.
        self._check_cycles(graph, result, skip=has_edge_reference_errors)

        return result

    # ── Rules ─────────────────────────────────────────────────────────────────

    def _check_empty(
        self, graph: WorkflowGraph, result: ValidationResult
    ) -> None:
        """Rule 1 — The graph must contain at least one node."""
        if not graph.nodes:
            result.add_error(
                "Workflow has no nodes. Add at least a Start node and an Output node."
            )

    def _check_duplicate_ids(
        self, graph: WorkflowGraph, result: ValidationResult
    ) -> None:
        """Rule 2 — Every node ID must be unique."""
        seen: Set[str] = set()
        for node in graph.nodes:
            if node.id in seen:
                result.add_error(
                    f"Duplicate node ID detected: '{node.id}'. "
                    "Each node must have a unique ID."
                )
            seen.add(node.id)

    def _check_start_node(
        self, graph: WorkflowGraph, result: ValidationResult
    ) -> None:
        """Rule 3 — Exactly one Start node must be present."""
        start_nodes = [n for n in graph.nodes if n.type == self.START_TYPE]

        if len(start_nodes) == 0:
            result.add_error(
                "No Start node found. Every workflow must begin with exactly one Start node."
            )
        elif len(start_nodes) > 1:
            ids = ", ".join(f"'{n.id}'" for n in start_nodes)
            result.add_error(
                f"Multiple Start nodes detected ({ids}). "
                "Only one Start node is allowed per workflow."
            )

    def _check_edge_references(
        self, graph: WorkflowGraph, result: ValidationResult
    ) -> None:
        """Rule 4 — Every edge must reference existing node IDs."""
        node_ids: Set[str] = {n.id for n in graph.nodes}

        for edge in graph.edges:
            if not edge.source:
                result.add_error(
                    f"Edge '{edge.id}' has an empty source — every edge must connect two nodes."
                )
            elif edge.source not in node_ids:
                result.add_error(
                    f"Edge '{edge.id}' references non-existent source node '{edge.source}'."
                )

            if not edge.target:
                result.add_error(
                    f"Edge '{edge.id}' has an empty target — every edge must connect two nodes."
                )
            elif edge.target not in node_ids:
                result.add_error(
                    f"Edge '{edge.id}' references non-existent target node '{edge.target}'."
                )

    def _check_orphan_nodes(
        self, graph: WorkflowGraph, result: ValidationResult
    ) -> None:
        """
        Rule 5 — Warn about nodes that have no edges at all.

        A single-node graph (e.g. just a Start node) is excluded from this
        check because there is nothing to connect it to.
        """
        if len(graph.nodes) <= 1:
            return

        connected: Set[str] = set()
        for edge in graph.edges:
            connected.add(edge.source)
            connected.add(edge.target)

        for node in graph.nodes:
            if node.id not in connected:
                result.add_warning(
                    f"Node '{node.id}' (type: {node.type}) has no edges "
                    "— it will not be reached during execution."
                )

    def _check_connectivity(
        self, graph: WorkflowGraph, result: ValidationResult
    ) -> None:
        """
        Rule 6 — All nodes must be reachable from the Start node.

        Uses BFS on the adjacency list built by the parser.
        Only runs when exactly one Start node is present (relies on rule 3).
        """
        start_nodes = [n for n in graph.nodes if n.type == self.START_TYPE]
        if len(start_nodes) != 1:
            return  # Rule 3 already reported the problem

        start_id = start_nodes[0].id
        visited: Set[str] = set()
        queue: List[str] = [start_id]

        while queue:
            current = queue.pop(0)
            if current in visited:
                continue
            visited.add(current)
            queue.extend(graph.adj.get(current, []))

        unreachable = [n for n in graph.nodes if n.id not in visited]
        for node in unreachable:
            result.add_error(
                f"Node '{node.id}' (type: {node.type}) is not reachable "
                "from the Start node. Connect it or remove it."
            )

    def _check_cycles(
        self, graph: WorkflowGraph, result: ValidationResult, *, skip: bool = False
    ) -> None:
        """
        Rule 7 — The graph must be a DAG (no cycles).

        Uses Kahn's algorithm: if topological sort cannot process all
        nodes, a cycle exists.

        Parameters
        ----------
        skip : bool
            When True the check is skipped entirely.  The caller sets this
            flag when rule-4 (edge reference) errors have already been
            found — a graph with missing nodes cannot have a meaningful
            topological sort and running Kahn's on it risks a KeyError.

        Safety guarantees
        -----------------
        * ``in_degree`` is built fresh from ``graph.nodes`` (not copied from
          the parser's partial map) so every known node has an entry.
        * Only edges whose both endpoints are known nodes contribute to the
          in-degree count, matching what the adjacency list actually contains.
        * Inside the Kahn loop, ``in_degree.get(neighbour)`` is used instead
          of direct indexing so that any unexpected missing key is silently
          skipped rather than raising a KeyError.
        """
        if skip or not graph.nodes:
            return

        node_ids: Set[str] = {n.id for n in graph.nodes}

        # Build in_degree from nodes — guarantees every node has an entry.
        in_degree: Dict[str, int] = {nid: 0 for nid in node_ids}

        # Only count edges between known nodes.
        for edge in graph.edges:
            if edge.source in node_ids and edge.target in node_ids:
                in_degree[edge.target] += 1

        queue: List[str] = [nid for nid, deg in in_degree.items() if deg == 0]
        processed = 0

        while queue:
            current = queue.pop(0)
            processed += 1
            for neighbour in graph.adj.get(current, []):
                # Secondary defence: skip neighbours not tracked in in_degree.
                # Under normal flow this branch is never hit (skip=True guards
                # against dangling refs), but it prevents a KeyError if the
                # graph data is unexpected in any way.
                current_degree = in_degree.get(neighbour)
                if current_degree is None:
                    continue
                in_degree[neighbour] = current_degree - 1
                if in_degree[neighbour] == 0:
                    queue.append(neighbour)

        if processed < len(graph.nodes):
            result.add_error(
                "The workflow graph contains a cycle. "
                "Cyclic workflows are not supported — remove the circular connection."
            )
