import type { FamilyData, ParentRelationship } from '../family/schema.ts'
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

function graphParentKind(kind: ParentRelationship['kind']): GraphParentKind {
  return kind === 'biological' ? 'biological' : 'other'
}

export function getGraphNodeId(kind: 'person' | 'union', id: string): string {
  return `${kind}:${encodeId(id)}`
}

export function getUnionIdsWithChildren(data: FamilyData): Set<string> {
  return new Set(
    data.parentGroups.flatMap((group) =>
      group.unionId ? [group.unionId] : [],
    ),
  )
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
  const unionsWithChildren = getUnionIdsWithChildren(data)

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
    if (!unionsWithChildren.has(unionId)) {
      const [firstPartnerId, secondPartnerId] = union.partners
      edges.push({
        id: edgeId(
          'union-partner',
          unionId,
          firstPartnerId,
          secondPartnerId,
        ),
        source: getGraphNodeId('person', firstPartnerId),
        target: getGraphNodeId('person', secondPartnerId),
        data: { relationship: 'union-partner' },
      })
      continue
    }

    nodes.push({
      id: unionNodeId,
      type: 'union',
      position: { x: 0, y: 0 },
      width: UNION_NODE_SIZE,
      height: UNION_NODE_SIZE,
      selectable: false,
      focusable: false,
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
  for (const group of data.parentGroups) {
    const parentKind = group.parents.some(
      (parent) => graphParentKind(parent.kind) === 'other',
    )
      ? 'other'
      : 'biological'
    if (group.unionId) {
      const key = edgeId('union-child', group.unionId, group.childId)
      const child: UnionChildEdge = unionChildren.get(key) ?? {
        unionId: group.unionId,
        childId: group.childId,
        parentKind: 'biological',
      }
      if (parentKind === 'other') child.parentKind = parentKind
      unionChildren.set(key, child)
      continue
    }

    for (const parent of group.parents) {
      edges.push(
        createParentEdge(
          edgeId('parent-child', parent.parentId, group.childId),
          getGraphNodeId('person', parent.parentId),
          getGraphNodeId('person', group.childId),
          graphParentKind(parent.kind),
        ),
      )
    }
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
