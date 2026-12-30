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
import { Box, Center, Group, Paper, Stack, Text } from '@mantine/core'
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
  fullPage?: boolean
  selectedPersonId: string | null
  onSelectedPersonChange: (personId: string | null) => void
}

export function FamilyGraph({
  avatarUrls,
  data,
  fullPage = false,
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
    <Paper
      aria-label="Family graph"
      bg="gray.0"
      className="family-graph"
      component="section"
      h={fullPage ? '100%' : 'min(78vh, 820px)'}
      mih={fullPage ? undefined : 420}
      miw={0}
      pos="relative"
      radius={fullPage ? 0 : 'md'}
      style={{ overflow: 'hidden' }}
      withBorder={!fullPage}
    >
      {graphState.status === 'loading' && (
        <Center inset={0} pos="absolute">
          <Text aria-live="polite" c="dimmed">
            Laying out family graph...
          </Text>
        </Center>
      )}
      {graphState.status === 'error' && (
        <Center inset={0} p="md" pos="absolute">
          <Text c="red.8" maw="36rem" role="alert" ta="center" w="90%">
            Could not lay out family graph: {graphState.message}
          </Text>
        </Center>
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
            if (node.type === 'person') {
              onSelectedPersonChange(node.data.person.id)
            }
          }}
          onEdgesChange={onEdgesChange}
          onNodesChange={onNodesChange}
          onPaneClick={() => onSelectedPersonChange(null)}
          panOnDrag
          zoomOnScroll
        >
          <Background color="var(--mantine-color-gray-3)" gap={24} size={1} />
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
                  <Box
                    style={{
                      borderTop: '2px solid var(--mantine-color-gray-6)',
                    }}
                    w="1.5rem"
                  />
                  <Text size="xs">Biological</Text>
                </Group>
                <Group gap="xs">
                  <Box
                    style={{
                      borderTop: '2px dotted var(--mantine-color-gray-6)',
                    }}
                    w="1.5rem"
                  />
                  <Text size="xs">Non-biological</Text>
                </Group>
              </Stack>
            </Paper>
          </Panel>
          <GraphSelectionController selectedPersonId={selectedPersonId} />
        </ReactFlow>
      )}
    </Paper>
  )
}
