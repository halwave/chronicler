import type { JSX } from 'react'
import {
  Divider,
  Drawer,
  Group,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import type { Person } from '../../services/family/schema.ts'
import type { PersonRelatives } from '../../services/family/getPersonRelatives.ts'
import { PersonAvatar } from '../PersonAvatar/PersonAvatar.tsx'
import { PersonDetailSection } from './PersonDetailSection.tsx'
import { PersonRelativeGroup } from './PersonRelativeGroup.tsx'

interface PersonDetailsProps {
  onClose: () => void
  onSelectPerson: (personId: string) => void
  person: Person
  relatives: PersonRelatives
}

export function PersonDetails({
  onClose,
  onSelectPerson,
  person,
  relatives,
}: PersonDetailsProps): JSX.Element {
  const relativeGroups = [
    {
      label: 'Biological parents',
      people: relatives.biologicalParents,
    },
    {
      label: 'Non-biological parents',
      people: relatives.otherParents,
    },
    {
      label: 'Partners',
      people: relatives.partners,
    },
    {
      label: 'Children',
      people: relatives.children,
    },
  ].filter(({ people }) => people.length > 0)
  const occupationDetails = [
    { label: 'Primary', value: person.primaryOccupation },
    { label: 'Also', value: person.secondaryOccupations?.join(', ') },
  ].filter(({ value }) => Boolean(value))
  const hasPersonalDetails = Boolean(
    person.birthLocation ||
      person.bio ||
      occupationDetails.length,
  )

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
          <PersonAvatar name={person.name} size="large" />
          <Stack gap={4}>
            <Title order={2}>{person.name}</Title>
            <Text c="dimmed">Born {person.birthDate}</Text>
            {person.birthLocation && (
              <Text c="dimmed">Born in {person.birthLocation}</Text>
            )}
            {person.deathDate && <Text c="dimmed">Died {person.deathDate}</Text>}
          </Stack>
        </Group>
        {person.bio && (
          <PersonDetailSection title="Biography">
            <Text style={{ whiteSpace: 'pre-wrap' }}>{person.bio}</Text>
          </PersonDetailSection>
        )}
        {occupationDetails.length > 0 && (
          <PersonDetailSection title="Occupations">
            {occupationDetails.map(({ label, value }) => (
              <Text key={label}>
                <Text span fw={600}>
                  {label}:
                </Text>{' '}
                {value}
              </Text>
            ))}
          </PersonDetailSection>
        )}
        {hasPersonalDetails && relativeGroups.length > 0 && <Divider />}
        {relativeGroups.map(({ label, people }) => (
          <PersonRelativeGroup
            key={label}
            label={label}
            onSelectPerson={onSelectPerson}
            people={people}
          />
        ))}
      </Stack>
    </Drawer>
  )
}
