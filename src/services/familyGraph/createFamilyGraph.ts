import type { FamilyData, ParentRelationship } from '../family/schema.ts'
import {
  PERSON_NODE_HEIGHT,
  PERSON_NODE_WIDTH,
  UNION_NODE_SIZE,
} from './constants.ts'
import type {
  FamilyGraph,
  FamilyGraphEdge,
  FamilyGraphNode,
  GraphParentKind,
} from './graphTypes.ts'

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
  unionsWithChildren: ReadonlySet<string> = getUnionIdsWithChildren(data),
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
      data: { personId, person },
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
      data: {
        status: union.status,
        startDate: union.startDate,
        endDate: union.endDate,
      },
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

  for (const group of data.parentGroups) {
    const parentKind = group.parents.some(
      (parent) => graphParentKind(parent.kind) === 'other',
    )
      ? 'other'
      : 'biological'
    if (group.unionId) {
      edges.push(
        createParentEdge(
          edgeId('union-child', group.unionId, group.childId),
          getGraphNodeId('union', group.unionId),
          getGraphNodeId('person', group.childId),
          parentKind,
        ),
      )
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

  return { nodes, edges }
}
