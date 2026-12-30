import type { JSX } from 'react'
import { Handle, Position } from '@xyflow/react'
import {
  PERSON_PARTNER_SOURCE_HANDLE_ID,
  PERSON_PARTNER_TARGET_HANDLE_ID,
} from '../../constants/graph.ts'

const handleStyle = {
  border: 0,
  height: 6,
  opacity: 0,
  width: 6,
}

interface GraphNodeHandlesProps {
  includePartnerHandles?: boolean
}

export function GraphNodeHandles({
  includePartnerHandles = false,
}: GraphNodeHandlesProps): JSX.Element {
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
      {includePartnerHandles && (
        <>
          <Handle
            id={PERSON_PARTNER_TARGET_HANDLE_ID}
            isConnectable={false}
            position={Position.Left}
            style={handleStyle}
            type="target"
          />
          <Handle
            id={PERSON_PARTNER_SOURCE_HANDLE_ID}
            isConnectable={false}
            position={Position.Right}
            style={handleStyle}
            type="source"
          />
        </>
      )}
    </>
  )
}
