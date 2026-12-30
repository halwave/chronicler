import type { JSX } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { UnionGraphNode } from '../../types/graph.ts'
import './UnionNode.css'

export function UnionNode({ data, selected }: NodeProps<UnionGraphNode>): JSX.Element {
  return (
    <>
      <Handle
        isConnectable={false}
        position={Position.Top}
        type="target"
      />
      <div
        aria-label={`Union: ${data.status}`}
        className={`union-junction${selected ? ' union-junction--selected' : ''}`}
        role="img"
      />
      <Handle
        isConnectable={false}
        position={Position.Bottom}
        type="source"
      />
    </>
  )
}
