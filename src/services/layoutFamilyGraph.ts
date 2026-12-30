import ELK, { type ElkNode } from 'elkjs/lib/elk-api.js'
import ElkWorker from 'elkjs/lib/elk-worker.min.js?worker&inline'
import {
  PERSON_PARTNER_SOURCE_HANDLE_ID,
  PERSON_PARTNER_TARGET_HANDLE_ID,
  UNION_NODE_SIZE,
} from '../constants/graph.ts'
import type { FamilyData } from '../family/schema.ts'
import {
  createFamilyGraph,
  getGraphNodeId,
  getUnionIdsWithChildren,
} from '../functions/createFamilyGraph.ts'
import { arrangeFamilyGraphRows } from './arrangeFamilyGraphRows.ts'
import type {
  FamilyGraph,
  FamilyGraphEdge,
  FamilyGraphNode,
} from '../types/graph.ts'

const elk = new ELK({ workerFactory: () => new ElkWorker() })

function createElkLayoutInput(
  graph: FamilyGraph,
  data: FamilyData,
  unionsWithChildren: ReadonlySet<string>,
): ElkNode {
  const graphNodesById = new Map(graph.nodes.map((node) => [node.id, node]))
  const layoutOnlyUnionNodes = Object.keys(data.unions)
    .filter((unionId) => !unionsWithChildren.has(unionId))
    .map((unionId) => ({
      id: getGraphNodeId('union', unionId),
      width: UNION_NODE_SIZE,
      height: UNION_NODE_SIZE,
    }))
  const layoutEdges = graph.edges.flatMap((edge) => {
    if (edge.data?.relationship === 'union-partner') {
      const sourceNode = graphNodesById.get(edge.source)
      const targetNode = graphNodesById.get(edge.target)
      if (sourceNode?.type === 'person' && targetNode?.type === 'person') {
        return []
      }
    }
    return [
      {
        id: edge.id,
        sources: [edge.source],
        targets: [edge.target],
      },
    ]
  })

  for (const [unionId, union] of Object.entries(data.unions)) {
    if (unionsWithChildren.has(unionId)) continue
    const unionNodeId = getGraphNodeId('union', unionId)
    for (const partnerId of union.partners) {
      const partnerNodeId = getGraphNodeId('person', partnerId)
      layoutEdges.push({
        id: JSON.stringify(['layout-union-partner', unionId, partnerId]),
        sources: [partnerNodeId],
        targets: [unionNodeId],
      })
    }
  }

  const layoutInput: ElkNode = {
    id: 'family',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'DOWN',
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.spacing.nodeNode': '44',
      'elk.layered.spacing.nodeNodeBetweenLayers': '88',
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
    },
    children: [
      ...graph.nodes.map((node) => ({
        id: node.id,
        width: node.width,
        height: node.height,
      })),
      ...layoutOnlyUnionNodes,
    ],
    edges: layoutEdges,
  }

  return layoutInput
}

function centerUnionNodes(
  data: FamilyData,
  nodes: FamilyGraphNode[],
  unionsWithChildren: ReadonlySet<string>,
): FamilyGraphNode[] {
  const nodesById = new Map(nodes.map((node) => [node.id, node]))
  const unionPositions = new Map<string, number>()
  for (const [unionId, union] of Object.entries(data.unions)) {
    if (!unionsWithChildren.has(unionId)) continue

    const [firstPartnerId, secondPartnerId] = union.partners
    const firstPartner = nodesById.get(getGraphNodeId('person', firstPartnerId))
    const secondPartner = nodesById.get(getGraphNodeId('person', secondPartnerId))
    const unionNode = nodesById.get(getGraphNodeId('union', unionId))

    if (
      firstPartner?.type !== 'person' ||
      secondPartner?.type !== 'person' ||
      unionNode?.type !== 'union'
    ) {
      throw new Error(
        `Could not center union node "${unionId}" between its partners.`,
      )
    }
    if (
      firstPartner.width === undefined ||
      secondPartner.width === undefined ||
      unionNode.width === undefined
    ) {
      throw new Error(`Cannot center union node "${unionId}" without node widths.`)
    }

    const partnerMidpoint =
      (firstPartner.position.x +
        firstPartner.width / 2 +
        secondPartner.position.x +
        secondPartner.width / 2) /
      2
    unionPositions.set(unionNode.id, partnerMidpoint - unionNode.width / 2)
  }

  return nodes.map((node) => {
    const x = unionPositions.get(node.id)
    return x === undefined
      ? node
      : { ...node, position: { ...node.position, x } }
  })
}

function orientDirectPartnerEdges(
  edges: FamilyGraphEdge[],
  nodes: FamilyGraphNode[],
): FamilyGraphEdge[] {
  const nodesById = new Map(nodes.map((node) => [node.id, node]))

  return edges.map((edge) => {
    if (edge.data?.relationship !== 'union-partner') return edge

    const sourceNode = nodesById.get(edge.source)
    const targetNode = nodesById.get(edge.target)
    if (sourceNode?.type !== 'person' || targetNode?.type !== 'person') {
      return edge
    }

    const [leftNode, rightNode] =
      sourceNode.position.x <= targetNode.position.x
        ? [sourceNode, targetNode]
        : [targetNode, sourceNode]
    return {
      ...edge,
      source: leftNode.id,
      target: rightNode.id,
      sourceHandle: PERSON_PARTNER_SOURCE_HANDLE_ID,
      targetHandle: PERSON_PARTNER_TARGET_HANDLE_ID,
    }
  })
}

export async function layoutFamilyGraph(
  data: FamilyData,
  avatarUrls: ReadonlyMap<string, string>,
): Promise<FamilyGraph> {
  const graph = createFamilyGraph(data, avatarUrls)
  const unionsWithChildren = getUnionIdsWithChildren(data)
  const layout = await elk.layout(
    createElkLayoutInput(graph, data, unionsWithChildren),
  )
  const layoutNodes = new Map(
    (layout.children ?? []).map((node) => [node.id, node]),
  )
  const positionedNodes: FamilyGraphNode[] = graph.nodes.map((node) => {
    const layoutNode = layoutNodes.get(node.id)
    if (layoutNode?.x === undefined || layoutNode.y === undefined) {
      throw new Error(
        `Layout did not return a position for graph node "${node.id}".`,
      )
    }

    return {
      ...node,
      position: { x: layoutNode.x, y: layoutNode.y },
    }
  })
  const arrangedNodes = arrangeFamilyGraphRows(data, positionedNodes)

  return {
    nodes: centerUnionNodes(data, arrangedNodes, unionsWithChildren),
    edges: orientDirectPartnerEdges(graph.edges, arrangedNodes),
  }
}
