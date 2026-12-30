import type { JSX } from 'react'
import { type NodeProps } from '@xyflow/react'
import { Paper } from '@mantine/core'
import type { UnionGraphNode } from '../../types/graph.ts'
import { GraphNodeHandles } from '../FamilyGraph/GraphNodeHandles.tsx'

export function UnionNode({ data, selected }: NodeProps<UnionGraphNode>): JSX.Element {
  return (
    <>
      <GraphNodeHandles />
      <Paper
        aria-label={`Union: ${data.status}`}
        bg={selected ? 'var(--mantine-primary-color-filled)' : 'gray.6'}
        bdrs="50%"
        bd="2px solid var(--mantine-color-body)"
        component="div"
        h="100%"
        role="img"
        style={{
          outline: selected
            ? '2px solid var(--mantine-primary-color-filled)'
            : '1px solid var(--mantine-color-gray-6)',
        }}
        w="100%"
      />
    </>
  )
}
