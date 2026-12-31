import type { JSX } from 'react'
import { Button, List } from '@mantine/core'
import type { Person } from '../../services/family/schema.ts'
import { PersonDetailSection } from './PersonDetailSection.tsx'

interface PersonRelativeGroupProps {
  label: string
  people: Record<string, Person>
  personIds: string[]
  onSelectPerson: (personId: string) => void
}

export function PersonRelativeGroup({
  label,
  people,
  personIds,
  onSelectPerson,
}: PersonRelativeGroupProps): JSX.Element {
  return (
    <PersonDetailSection title={label}>
      <List listStyleType="none" spacing="xs">
        {personIds.map((personId) => (
          <List.Item key={personId}>
            <Button
              onClick={() => onSelectPerson(personId)}
              type="button"
              variant="subtle"
            >
              {people[personId].name}
            </Button>
          </List.Item>
        ))}
      </List>
    </PersonDetailSection>
  )
}
