import type { JSX } from 'react'
import { type NodeProps } from '@xyflow/react'
import type { UnionGraphNode } from '../../types/graph.ts'
import { GraphNodeHandles } from '../FamilyGraph/GraphNodeHandles.tsx'
import './UnionNode.css'

export function UnionNode({ data, selected }: NodeProps<UnionGraphNode>): JSX.Element {
  return (
    <>
      <GraphNodeHandles />
      <div
        aria-label={`Union: ${data.status}`}
        className={`union-junction${selected ? ' union-junction--selected' : ''}`}
        role="img"
      />
    </>
  )
}
