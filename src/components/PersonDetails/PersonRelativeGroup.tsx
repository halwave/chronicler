import type { JSX } from 'react'
import { Button, List } from '@mantine/core'
import type { Person } from '../../services/family/schema.ts'
import { PersonDetailSection } from './PersonDetailSection.tsx'

interface PersonRelativeGroupProps {
  label: string
  people: Person[]
  onSelectPerson: (personId: string) => void
}

export function PersonRelativeGroup({
  label,
  people,
  onSelectPerson,
}: PersonRelativeGroupProps): JSX.Element {
  return (
    <PersonDetailSection title={label}>
      <List listStyleType="none" spacing="xs">
        {people.map((relative) => (
          <List.Item key={relative.id}>
            <Button
              onClick={() => onSelectPerson(relative.id)}
              type="button"
              variant="subtle"
            >
              {relative.name}
            </Button>
          </List.Item>
        ))}
      </List>
    </PersonDetailSection>
  )
}
