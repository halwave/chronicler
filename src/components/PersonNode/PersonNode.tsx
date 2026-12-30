import { useState, type JSX } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import type { PersonGraphNode } from '../../types/graph.ts'
import './PersonNode.css'

function getInitials(name: string): string {
  const nameParts = name.trim().split(/\s+/)
  const firstInitial = nameParts[0]?.[0] ?? ''
  const lastInitial = nameParts.length > 1 ? nameParts[nameParts.length - 1]?.[0] ?? '' : ''
  return `${firstInitial}${lastInitial}`.toUpperCase()
}

export function PersonNode({ data, selected }: NodeProps<PersonGraphNode>): JSX.Element {
  const { person } = data
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | undefined>()
  const birthYear = person.birthDate.slice(0, 4)
  const deathYear = person.deathDate?.slice(0, 4)
  const lifeYears = deathYear ? `${birthYear}-${deathYear}` : `Born ${birthYear}`
  const showAvatar = data.avatarUrl !== undefined && data.avatarUrl !== failedAvatarUrl

  return (
    <article className={`person-card${selected ? ' person-card--selected' : ''}`}>
      <Handle
        isConnectable={false}
        position={Position.Top}
        type="target"
      />
      <div aria-hidden="true" className="person-card__avatar">
        {showAvatar ? (
          <img
            alt=""
            onError={() => setFailedAvatarUrl(data.avatarUrl)}
            src={data.avatarUrl}
          />
        ) : (
          getInitials(person.name)
        )}
      </div>
      <div className="person-card__details">
        <strong className="person-card__name">{person.name}</strong>
        <span className="person-card__years">{lifeYears}</span>
      </div>
      <Handle
        isConnectable={false}
        position={Position.Bottom}
        type="source"
      />
    </article>
  )
}
