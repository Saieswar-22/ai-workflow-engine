"""
engine/graph/traversal.py
=========================
Produces a topologically ordered list of nodes for a validated graph.

Algorithm: BFS from the Start node.
BFS is chosen over DFS because it naturally produces a layer-by-layer
(breadth-first) ordering that maps cleanly to a human-readable execution
sequence (step 1, step 2, …).

This module assumes the graph has already been validated:
- Exactly one Start node.
- No cycles.
- No unreachable nodes.

If called on an invalid graph the traversal returns whatever nodes BFS
can reach — the caller (WorkflowPlanner) already checks is_valid before
invoking this.
"""
from __future__ import annotations

from typing import List, Set

from app.engine.graph.parser import FlowNode, WorkflowGraph


class GraphTraversal:
    """
    Stateless traversal helper — create once, call ``topological_order()``
    many times.
    """

    START_TYPE: str = "start"

    def topological_order(self, graph: WorkflowGraph) -> List[FlowNode]:
        """
        Return all reachable nodes in BFS order beginning at the Start node.

        Parameters
        ----------
        graph : WorkflowGraph
            A validated, cycle-free workflow graph.

        Returns
        -------
        List[FlowNode]
            Nodes in execution order (index 0 = first step).
            Returns an empty list if no Start node exists.
        """
        start_nodes = [n for n in graph.nodes if n.type == self.START_TYPE]
        if not start_nodes:
            return []

        start_id: str = start_nodes[0].id
        visited: Set[str] = set()
        queue: List[str] = [start_id]
        ordered: List[FlowNode] = []

        while queue:
            current_id = queue.pop(0)
            if current_id in visited:
                continue

            visited.add(current_id)
            node = graph.node_map.get(current_id)
            if node:
                ordered.append(node)

            # Enqueue unvisited neighbours (preserves adjacency list order)
            for neighbour_id in graph.adj.get(current_id, []):
                if neighbour_id not in visited:
                    queue.append(neighbour_id)

        return ordered
