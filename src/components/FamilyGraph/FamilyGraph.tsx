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
import { Box, Center, Group, Paper, Select, Stack, Text } from '@mantine/core'
import type { FamilyData } from '../../services/family/schema.ts'
import { layoutFamilyGraph } from '../../services/familyGraph/layoutFamilyGraph.ts'
import type {
  FamilyGraphEdge,
  FamilyGraphNode,
} from '../../services/familyGraph/graphTypes.ts'
import { getErrorMessage } from '../../services/errorService.ts'
import { GraphSelectionController } from './GraphSelectionController.tsx'
import { PersonNode } from '../PersonNode/PersonNode.tsx'
import { UnionNode } from '../UnionNode/UnionNode.tsx'
import './FamilyGraph.css'

const nodeTypes: NodeTypes = {
  person: PersonNode,
  union: UnionNode,
}

const parentRelationshipLegend = [
  ['Biological', 'solid'],
  ['Non-biological', 'dotted'],
] as const

type GraphState =
  | { status: 'loading' }
  | { status: 'ready' }
  | { status: 'error'; message: string }

interface FamilyGraphProps {
  data: FamilyData
  fullPage?: boolean
  selectedPersonId: string | null
  onSelectedPersonChange: (personId: string | null) => void
}

export function FamilyGraph({
  data,
  fullPage = false,
  onSelectedPersonChange,
  selectedPersonId,
}: FamilyGraphProps): JSX.Element {
  const personOptions = Object.entries(data.people).map(
    ([personId, person]) => ({ value: personId, label: person.name }),
  )
  const [graphState, setGraphState] = useState<GraphState>({ status: 'loading' })
  const [nodes, setNodes, onNodesChange] = useNodesState<FamilyGraphNode>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<FamilyGraphEdge>([])

  useEffect(() => {
    let active = true

    void layoutFamilyGraph(data)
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
  }, [data, setEdges, setNodes])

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
              onSelectedPersonChange(node.data.personId)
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
                {parentRelationshipLegend.map(([label, lineStyle]) => (
                  <Group gap="xs" key={label}>
                    <Box style={{ borderTop: `2px ${lineStyle} var(--mantine-color-gray-6)` }} w="1.5rem" />
                    <Text size="xs">{label}</Text>
                  </Group>
                ))}
              </Stack>
            </Paper>
          </Panel>
          <Panel position="top-right">
            <Select
              aria-label="Find a person"
              clearable
              data={personOptions}
              onChange={onSelectedPersonChange}
              placeholder="Find a person"
              searchable
              size="xs"
              value={selectedPersonId}
              w={240}
            />
          </Panel>
          <GraphSelectionController selectedPersonId={selectedPersonId} />
        </ReactFlow>
      )}
    </Paper>
  )
}
