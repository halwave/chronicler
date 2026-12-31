import type { JSX } from 'react'
import { type NodeProps } from '@xyflow/react'
import { Paper } from '@mantine/core'
import type { UnionGraphNode } from '../../services/familyGraph/graphTypes.ts'
import { GraphNodeHandles } from '../FamilyGraph/GraphNodeHandles.tsx'

export function UnionNode({ data }: NodeProps<UnionGraphNode>): JSX.Element {
  const statusLabel = `${data.status[0].toUpperCase()}${data.status.slice(1)}`

  return (
    <>
      <GraphNodeHandles />
      <Paper
        aria-label={`Union: ${statusLabel}, ${data.startDate} - ${data.endDate ?? 'ongoing'}`}
        bg="gray.6"
        bdrs="50%"
        bd="2px solid var(--mantine-color-body)"
        component="div"
        h="100%"
        role="img"
        style={{ outline: '1px solid var(--mantine-color-gray-6)' }}
        w="100%"
      />
    </>
  )
}
