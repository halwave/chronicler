import type { FamilyGraphEdge } from './graphTypes.ts'

export interface FamilyNeighborhood {
  nodeIds: Set<string>
  edgeIds: Set<string>
}

export function getFamilyNeighborhood(
  selectedNodeId: string,
  edges: readonly FamilyGraphEdge[],
): FamilyNeighborhood {
  const nodeIds = new Set([selectedNodeId])
  const edgeIds = new Set<string>()
  let frontier = new Set([selectedNodeId])

  for (let depth = 0; depth < 2; depth += 1) {
    const nextFrontier = new Set<string>()
    for (const edge of edges) {
      if (!frontier.has(edge.source) && !frontier.has(edge.target)) continue

      edgeIds.add(edge.id)
      for (const nodeId of [edge.source, edge.target]) {
        if (nodeIds.has(nodeId)) continue
        nodeIds.add(nodeId)
        nextFrontier.add(nodeId)
      }
    }
    frontier = nextFrontier
  }

  return { nodeIds, edgeIds }
}
