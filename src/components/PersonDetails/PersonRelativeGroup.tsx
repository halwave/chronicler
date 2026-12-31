import type { JSX } from 'react'
import { Button, List, Stack, Text } from '@mantine/core'
import type { Person } from '../../services/family/schema.ts'
import { PersonDetailSection } from './PersonDetailSection.tsx'

export interface PersonRelativeItem {
  personId: string
  unionDetails?: string[]
}

interface PersonRelativeGroupProps {
  label: string
  people: Record<string, Person>
  relatives: PersonRelativeItem[]
  onSelectPerson: (personId: string) => void
}

export function PersonRelativeGroup({
  label,
  people,
  relatives,
  onSelectPerson,
}: PersonRelativeGroupProps): JSX.Element {
  return (
    <PersonDetailSection title={label}>
      <List listStyleType="none" spacing="xs">
        {relatives.map(({ personId, unionDetails }) => (
          <List.Item key={personId}>
            <Stack align="flex-start" gap={0}>
              <Button
                onClick={() => onSelectPerson(personId)}
                type="button"
                variant="subtle"
              >
                {people[personId].name}
              </Button>
              {unionDetails?.map((detail, index) => (
                <Text
                  c="dimmed"
                  key={`${personId}-${index}`}
                  ml="sm"
                  size="xs"
                >
                  {detail}
                </Text>
              ))}
            </Stack>
          </List.Item>
        ))}
      </List>
    </PersonDetailSection>
  )
}
