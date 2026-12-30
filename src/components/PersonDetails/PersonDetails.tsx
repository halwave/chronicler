import type { JSX } from 'react'
import { Button, Divider, Drawer, Group, List, Stack, Text, Title } from '@mantine/core'
import type { Person } from '../../family/schema.ts'
import type { PersonRelatives } from '../../functions/getPersonRelatives.ts'
import { PersonAvatar } from '../PersonAvatar/PersonAvatar.tsx'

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
    <Drawer
      aria-label={`Details for ${person.name}`}
      closeButtonProps={{ 'aria-label': 'Close person details' }}
      onClose={onClose}
      opened
      position="right"
      size={420}
      title="Person details"
    >
      <Stack gap="lg">
        <Group align="center" gap="md">
          <PersonAvatar name={person.name} size="large" url={avatarUrl} />
          <Stack gap={4}>
            <Title order={2}>{person.name}</Title>
            <Text c="dimmed">Born {person.birthDate}</Text>
            {person.deathDate && <Text c="dimmed">Died {person.deathDate}</Text>}
          </Stack>
        </Group>
        {person.bio && (
          <section>
            <Text fw={600} mb="xs">
              Biography
            </Text>
            <Text style={{ whiteSpace: 'pre-wrap' }}>{person.bio}</Text>
          </section>
        )}
        <Divider />
        {relativeGroups.map(({ label, people }) => (
          <section aria-label={label} key={label}>
            <Text fw={600} mb="xs">
              {label}
            </Text>
            {people.length === 0 ? (
              <Text c="dimmed" size="sm">
                None listed.
              </Text>
            ) : (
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
            )}
          </section>
        ))}
      </Stack>
    </Drawer>
  )
}
