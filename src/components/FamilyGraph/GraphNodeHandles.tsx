import type { JSX } from 'react'
import { Handle, Position } from '@xyflow/react'
import {
  PERSON_PARTNER_SOURCE_HANDLE_ID,
  PERSON_PARTNER_TARGET_HANDLE_ID,
} from '../../services/familyGraph/constants.ts'

const handleStyle = {
  border: 0,
  height: 6,
  opacity: 0,
  width: 6,
}

interface GraphNodeHandlesProps {
  includePartnerHandles?: boolean
}

const graphNodeHandle = (
  position: Position,
  type: 'source' | 'target',
  id?: string,
): JSX.Element => (
  <Handle
    id={id}
    isConnectable={false}
    position={position}
    style={handleStyle}
    type={type}
  />
)

export function GraphNodeHandles({
  includePartnerHandles = false,
}: GraphNodeHandlesProps): JSX.Element {
  return (
    <>
      {graphNodeHandle(Position.Top, 'target')}
      {graphNodeHandle(Position.Bottom, 'source')}
      {includePartnerHandles &&
        graphNodeHandle(
          Position.Left,
          'target',
          PERSON_PARTNER_TARGET_HANDLE_ID,
        )}
      {includePartnerHandles &&
        graphNodeHandle(
          Position.Right,
          'source',
          PERSON_PARTNER_SOURCE_HANDLE_ID,
        )}
    </>
  )
}
