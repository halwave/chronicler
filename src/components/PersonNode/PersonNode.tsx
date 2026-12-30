import type { JSX } from 'react'
import { type NodeProps } from '@xyflow/react'
import type { PersonGraphNode } from '../../types/graph.ts'
import { PersonAvatar } from '../PersonAvatar/PersonAvatar.tsx'
import { GraphNodeHandles } from '../FamilyGraph/GraphNodeHandles.tsx'
import './PersonNode.css'

export function PersonNode({ data, selected }: NodeProps<PersonGraphNode>): JSX.Element {
  const { person } = data
  const birthYear = person.birthDate.slice(0, 4)
  const deathYear = person.deathDate?.slice(0, 4)
  const lifeYears = deathYear ? `${birthYear}-${deathYear}` : `Born ${birthYear}`

  return (
    <article className={`person-card${selected ? ' person-card--selected' : ''}`}>
      <GraphNodeHandles />
      <PersonAvatar name={person.name} size="small" url={data.avatarUrl} />
      <div className="person-card__details">
        <strong className="person-card__name">{person.name}</strong>
        <span className="person-card__years">{lifeYears}</span>
      </div>
    </article>
  )
}
