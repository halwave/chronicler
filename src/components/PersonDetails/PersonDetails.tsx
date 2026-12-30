import type { JSX } from 'react'
import type { Person } from '../../family/schema.ts'
import type { PersonRelatives } from '../../functions/getPersonRelatives.ts'
import { PersonAvatar } from '../PersonAvatar/PersonAvatar.tsx'
import './PersonDetails.css'

interface PersonDetailsProps {
  avatarUrl: string | undefined
  onClose: () => void
  onSelectPerson: (personId: string) => void
  person: Person
  relatives: PersonRelatives
}

export function PersonDetails({
  avatarUrl,
  onClose,
  onSelectPerson,
  person,
  relatives,
}: PersonDetailsProps): JSX.Element {
  const relativeGroups: { label: string; people: Person[] }[] = [
    { label: 'Parents', people: relatives.parents },
    { label: 'Partners', people: relatives.partners },
    { label: 'Children', people: relatives.children },
  ]

  return (
    <aside aria-label={`Details for ${person.name}`} className="person-details">
      <header className="person-details__header">
        <h2>Person details</h2>
        <button onClick={onClose} type="button">
          Close
        </button>
      </header>
      <div className="person-details__identity">
        <PersonAvatar name={person.name} size="large" url={avatarUrl} />
        <h3>{person.name}</h3>
      </div>
      <dl className="person-details__dates">
        <dt>Born</dt>
        <dd>{person.birthDate}</dd>
        {person.deathDate && (
          <>
            <dt>Died</dt>
            <dd>{person.deathDate}</dd>
          </>
        )}
      </dl>
      {person.bio && (
        <section className="person-details__bio">
          <h3>Biography</h3>
          <p>{person.bio}</p>
        </section>
      )}
      <div className="person-details__relatives">
        {relativeGroups.map(({ label, people }) => (
          <section aria-label={label} key={label}>
            <h3>{label}</h3>
            {people.length === 0 ? (
              <p>None listed.</p>
            ) : (
              <ul>
                {people.map((relative) => (
                  <li key={relative.id}>
                    <button
                      onClick={() => onSelectPerson(relative.id)}
                      type="button"
                    >
                      {relative.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </aside>
  )
}
