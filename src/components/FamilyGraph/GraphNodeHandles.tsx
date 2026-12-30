import type { JSX } from 'react'
import { Handle, Position } from '@xyflow/react'

const handleStyle = {
  border: 0,
  height: 6,
  opacity: 0,
  width: 6,
}

export function GraphNodeHandles(): JSX.Element {
  return (
    <>
      <Handle
        isConnectable={false}
        position={Position.Top}
        style={handleStyle}
        type="target"
      />
      <Handle
        isConnectable={false}
        position={Position.Bottom}
        style={handleStyle}
        type="source"
      />
    </>
  )
}
