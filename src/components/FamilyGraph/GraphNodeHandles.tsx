import type { JSX } from 'react'
import { Handle, Position } from '@xyflow/react'

export function GraphNodeHandles(): JSX.Element {
  return (
    <>
      <Handle
        isConnectable={false}
        position={Position.Top}
        type="target"
      />
      <Handle
        isConnectable={false}
        position={Position.Bottom}
        type="source"
      />
    </>
  )
}
