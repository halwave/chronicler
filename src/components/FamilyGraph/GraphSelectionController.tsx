import { useEffect } from 'react'
import { useReactFlow } from '@xyflow/react'
import { getGraphNodeId } from '../../services/familyGraph/createFamilyGraph.ts'
import { getFamilyNeighborhood } from '../../services/familyGraph/getFamilyNeighborhood.ts'
import type { FamilyGraphEdge, FamilyGraphNode } from '../../services/familyGraph/graphTypes.ts'

interface GraphSelectionControllerProps {
  selectedPersonId: string | null
}

export function GraphSelectionController({
  selectedPersonId,
}: GraphSelectionControllerProps): null {
  const reactFlow = useReactFlow<FamilyGraphNode, FamilyGraphEdge>()

  useEffect(() => {
    const selectedNodeId =
      selectedPersonId === null
        ? null
        : getGraphNodeId('person', selectedPersonId)
    const edges = reactFlow.getEdges()
    const neighborhood =
      selectedNodeId === null
        ? undefined
        : getFamilyNeighborhood(selectedNodeId, edges)

    reactFlow.setNodes((currentNodes) =>
      currentNodes.map((node) => {
        const selected = node.type === 'person' && node.id === selectedNodeId
        return {
          ...node,
          selected,
          style:
            neighborhood === undefined
              ? undefined
              : {
                  ...node.style,
                  opacity: neighborhood.nodeIds.has(node.id) ? 1 : 0.16,
                  transition: 'opacity 180ms ease',
                },
        }
      }),
    )

    reactFlow.setEdges((currentEdges) =>
      currentEdges.map((edge) => {
        const {
          opacity: _opacity,
          strokeWidth: _strokeWidth,
          transition: _transition,
          ...baseStyle
        } = edge.style ?? {}
        if (neighborhood === undefined) {
          return {
            ...edge,
            style: Object.keys(baseStyle).length > 0 ? baseStyle : undefined,
          }
        }

        const highlighted = neighborhood.edgeIds.has(edge.id)
        return {
          ...edge,
          style: {
            ...baseStyle,
            opacity: highlighted ? 1 : 0.12,
            strokeWidth: highlighted ? 2 : 1,
            transition: 'opacity 180ms ease, stroke-width 180ms ease',
          },
        }
      }),
    )

    if (selectedNodeId !== null) {
      void reactFlow.fitView({
        duration: 300,
        nodes: [...(neighborhood?.nodeIds ?? [selectedNodeId])].map((id) => ({
          id,
        })),
        padding: 0.2,
      })
    }
  }, [reactFlow, selectedPersonId])

  return null
}
