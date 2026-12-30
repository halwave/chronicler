import { useEffect, useState, type JSX } from 'react'
import {
  Background,
  Controls,
  Panel,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Group, Paper, Stack, Text } from '@mantine/core'
import type { FamilyData } from '../../family/schema.ts'
import { layoutFamilyGraph } from '../../services/layoutFamilyGraph.ts'
import type {
  FamilyGraphEdge,
  FamilyGraphNode,
} from '../../types/graph.ts'
import { getErrorMessage } from '../../services/errorService.ts'
import { GraphSelectionController } from './GraphSelectionController.tsx'
import { PersonNode } from '../PersonNode/PersonNode.tsx'
import { UnionNode } from '../UnionNode/UnionNode.tsx'
import './FamilyGraph.css'

const nodeTypes: NodeTypes = {
  person: PersonNode,
  union: UnionNode,
}

type GraphState =
  | { status: 'loading' }
  | { status: 'ready' }
  | { status: 'error'; message: string }

interface FamilyGraphProps {
  data: FamilyData
  avatarUrls: ReadonlyMap<string, string>
  selectedPersonId: string | null
  onSelectedPersonChange: (personId: string | null) => void
}

export function FamilyGraph({
  avatarUrls,
  data,
  onSelectedPersonChange,
  selectedPersonId,
}: FamilyGraphProps): JSX.Element {
  const [graphState, setGraphState] = useState<GraphState>({ status: 'loading' })
  const [nodes, setNodes, onNodesChange] = useNodesState<FamilyGraphNode>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<FamilyGraphEdge>([])

  useEffect(() => {
    let active = true

    void layoutFamilyGraph(data, avatarUrls)
      .then((graph) => {
        if (!active) return
        setNodes(graph.nodes)
        setEdges(graph.edges)
        setGraphState({ status: 'ready' })
      })
      .catch((error: unknown) => {
        if (!active) return
        const message = getErrorMessage(
          error,
          'The family graph could not be laid out.',
        )
        setGraphState({ status: 'error', message })
      })

    return () => {
      active = false
    }
  }, [avatarUrls, data, setEdges, setNodes])

  return (
    <section aria-label="Family graph" className="family-graph">
      {graphState.status === 'loading' && (
        <p aria-live="polite" className="graph-message">
          Laying out family graph...
        </p>
      )}
      {graphState.status === 'error' && (
        <p className="graph-message graph-message--error" role="alert">
          Could not lay out family graph: {graphState.message}
        </p>
      )}
      {graphState.status === 'ready' && (
        <ReactFlow
          edges={edges}
          fitView
          fitViewOptions={{ padding: '5%' }}
          nodes={nodes}
          nodesConnectable={false}
          nodesDraggable={false}
          nodeTypes={nodeTypes}
          onNodeClick={(_event, node) => {
            onSelectedPersonChange(
              node.type === 'person' ? node.data.person.id : null,
            )
          }}
          onEdgesChange={onEdgesChange}
          onNodesChange={onNodesChange}
          onPaneClick={() => onSelectedPersonChange(null)}
          panOnDrag
          zoomOnScroll
        >
          <Background color="var(--family-graph-grid-color)" gap={24} size={1} />
          <Controls showInteractive={false} />
          <Panel position="top-left">
            <Paper
              aria-label="Parent relationship lines"
              px="sm"
              py="xs"
              radius="sm"
              role="group"
              withBorder
            >
              <Stack gap={4}>
                <Group gap="xs">
                  <span className="family-graph__legend-line" />
                  <Text size="xs">Biological</Text>
                </Group>
                <Group gap="xs">
                  <span className="family-graph__legend-line family-graph__legend-line--other" />
                  <Text size="xs">Non-biological</Text>
                </Group>
              </Stack>
            </Paper>
          </Panel>
          <GraphSelectionController selectedPersonId={selectedPersonId} />
        </ReactFlow>
      )}
    </section>
  )
}
