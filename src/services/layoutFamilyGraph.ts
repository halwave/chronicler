import ELK, { type ElkNode } from 'elkjs/lib/elk-api.js'
import elkWorkerUrl from 'elkjs/lib/elk-worker.min.js?url'
import type { FamilyData } from '../family/schema.ts'
import { createFamilyGraph } from '../functions/createFamilyGraph.ts'
import type { FamilyGraph, FamilyGraphNode } from '../types/graph.ts'

const elk = new ELK({ workerUrl: elkWorkerUrl })

export async function layoutFamilyGraph(
  data: FamilyData,
  avatarUrls: ReadonlyMap<string, string>,
): Promise<FamilyGraph> {
  const graph = createFamilyGraph(data, avatarUrls)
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
    children: graph.nodes.map((node) => ({
      id: node.id,
      width: node.width,
      height: node.height,
    })),
    edges: graph.edges.map((edge) => ({
      id: edge.id,
      sources: [edge.source],
      targets: [edge.target],
    })),
  }

  const layout = await elk.layout(layoutInput)
  const layoutNodes = new Map(
    (layout.children ?? []).map((node) => [node.id, node]),
  )
  const positionedNodes: FamilyGraphNode[] = graph.nodes.map((node) => {
    const layoutNode = layoutNodes.get(node.id)
    if (layoutNode?.x === undefined || layoutNode.y === undefined) {
      throw new Error(`Layout did not return a position for graph node "${node.id}".`)
    }

    return {
      ...node,
      position: { x: layoutNode.x, y: layoutNode.y },
    }
  })

  return { nodes: positionedNodes, edges: graph.edges }
}
