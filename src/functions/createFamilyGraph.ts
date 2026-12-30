import type { FamilyData } from '../family/schema.ts'
import {
  PERSON_NODE_HEIGHT,
  PERSON_NODE_WIDTH,
  UNION_NODE_SIZE,
} from '../constants/graph.ts'
import type {
  FamilyGraph,
  FamilyGraphEdge,
  FamilyGraphNode,
} from '../types/graph.ts'

export function getGraphNodeId(kind: 'person' | 'union', id: string): string {
  return `${kind}:${id.length}:${id}`
}

function edgeId(
  kind: 'union-partner' | 'union-child' | 'parent-child',
  ...ids: string[]
): string {
  return `${kind}:${ids.map((id) => `${id.length}:${id}`).join('')}`
}

export function createFamilyGraph(
  data: FamilyData,
  avatarUrls: ReadonlyMap<string, string> = new Map(),
): FamilyGraph {
  const nodes: FamilyGraphNode[] = []
  const edges: FamilyGraphEdge[] = []

  for (const [personId, person] of Object.entries(data.people)) {
    nodes.push({
      id: getGraphNodeId('person', personId),
      type: 'person',
      position: { x: 0, y: 0 },
      width: PERSON_NODE_WIDTH,
      height: PERSON_NODE_HEIGHT,
      data: {
        person,
        avatarUrl: person.avatar ? avatarUrls.get(person.avatar) : undefined,
      },
    })
  }

  for (const [unionId, union] of Object.entries(data.unions)) {
    const unionNodeId = getGraphNodeId('union', unionId)
    nodes.push({
      id: unionNodeId,
      type: 'union',
      position: { x: 0, y: 0 },
      width: UNION_NODE_SIZE,
      height: UNION_NODE_SIZE,
      data: { status: union.status },
    })

    for (const partnerId of union.partners) {
      edges.push({
        id: edgeId('union-partner', unionId, partnerId),
        source: getGraphNodeId('person', partnerId),
        target: unionNodeId,
        data: { relationship: 'union-partner' },
      })
    }
  }

  const unionChildren = new Set<string>()
  for (const link of data.parentLinks) {
    if (link.unionId) {
      const key = edgeId('union-child', link.unionId, link.childId)
      if (unionChildren.has(key)) continue
      unionChildren.add(key)
      edges.push({
        id: key,
        source: getGraphNodeId('union', link.unionId),
        target: getGraphNodeId('person', link.childId),
        data: { relationship: 'parent' },
      })
      continue
    }

    edges.push({
      id: edgeId('parent-child', link.parentId, link.childId),
      source: getGraphNodeId('person', link.parentId),
      target: getGraphNodeId('person', link.childId),
      data: { relationship: 'parent' },
    })
  }

  return { nodes, edges }
}
