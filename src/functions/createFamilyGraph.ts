import type { FamilyData, ParentLink } from '../family/schema.ts'
import {
  PERSON_NODE_HEIGHT,
  PERSON_NODE_WIDTH,
  UNION_NODE_SIZE,
} from '../constants/graph.ts'
import type {
  FamilyGraph,
  FamilyGraphEdge,
  FamilyGraphNode,
  GraphParentKind,
} from '../types/graph.ts'

interface UnionChildEdge {
  unionId: string
  childId: string
  parentKind: GraphParentKind
}

function encodeId(id: string): string {
  return `${id.length}:${id}`
}

function graphParentKind(kind: ParentLink['kind']): GraphParentKind {
  return kind === 'biological' ? 'biological' : 'other'
}

export function getGraphNodeId(kind: 'person' | 'union', id: string): string {
  return `${kind}:${encodeId(id)}`
}

function edgeId(
  kind: 'union-partner' | 'union-child' | 'parent-child',
  ...ids: string[]
): string {
  return `${kind}:${ids.map(encodeId).join('')}`
}

function createParentEdge(
  id: string,
  source: string,
  target: string,
  parentKind: GraphParentKind,
): FamilyGraphEdge {
  return {
    id,
    source,
    target,
    data: { relationship: 'parent', parentKind },
    style:
      parentKind === 'biological'
        ? undefined
        : { strokeDasharray: '2 4', strokeLinecap: 'round' },
  }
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

  const unionChildren = new Map<string, UnionChildEdge>()
  for (const link of data.parentLinks) {
    const parentKind = graphParentKind(link.kind)
    if (link.unionId) {
      const key = edgeId('union-child', link.unionId, link.childId)
      const child: UnionChildEdge = unionChildren.get(key) ?? {
        unionId: link.unionId,
        childId: link.childId,
        parentKind: 'biological',
      }
      if (parentKind === 'other') child.parentKind = parentKind
      unionChildren.set(key, child)
      continue
    }

    edges.push(
      createParentEdge(
        edgeId('parent-child', link.parentId, link.childId),
        getGraphNodeId('person', link.parentId),
        getGraphNodeId('person', link.childId),
        parentKind,
      ),
    )
  }

  for (const [id, child] of unionChildren) {
    edges.push(
      createParentEdge(
        id,
        getGraphNodeId('union', child.unionId),
        getGraphNodeId('person', child.childId),
        child.parentKind,
      ),
    )
  }

  return { nodes, edges }
}
