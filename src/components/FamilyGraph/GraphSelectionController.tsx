import { useEffect } from 'react'
import { useReactFlow } from '@xyflow/react'
import { getGraphNodeId } from '../../services/familyGraph/createFamilyGraph.ts'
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

    reactFlow.setNodes((currentNodes) =>
      currentNodes.map((node) => {
        if (node.type !== 'person' && selectedNodeId === null) return node

        const selected = node.id === selectedNodeId
        return node.selected === selected ? node : { ...node, selected }
      }),
    )

    if (selectedNodeId !== null) {
      void reactFlow.fitView({
        duration: 300,
        nodes: [{ id: selectedNodeId }],
        padding: 0.2,
      })
    }
  }, [reactFlow, selectedPersonId])

  return null
}
