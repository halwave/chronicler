import type { JSX } from 'react'
import {
  Divider,
  Drawer,
  Group,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import type { FamilyUnion, Person } from '../../services/family/schema.ts'
import type { PersonRelatives } from '../../services/family/getPersonRelatives.ts'
import { PersonAvatar } from '../PersonAvatar/PersonAvatar.tsx'
import { PersonDetailSection } from './PersonDetailSection.tsx'
import {
  PersonRelativeGroup,
  type PersonRelativeItem,
} from './PersonRelativeGroup.tsx'

interface PersonDetailsProps {
  onClose: () => void
  onSelectPerson: (personId: string) => void
  people: Record<string, Person>
  unions: Record<string, FamilyUnion>
  person: Person
  relatives: PersonRelatives
}

function formatUnionStatus(status: FamilyUnion['status']): string {
  return `${status[0].toUpperCase()}${status.slice(1)}`
}

export function PersonDetails({
  onClose,
  onSelectPerson,
  people,
  unions,
  person,
  relatives,
}: PersonDetailsProps): JSX.Element {
  const relativeGroups: { label: string; relatives: PersonRelativeItem[] }[] = [
    {
      label: 'Biological parents',
      relatives: relatives.biologicalParentIds.map((personId) => ({ personId })),
    },
    {
      label: 'Non-biological parents',
      relatives: relatives.otherParentIds.map((personId) => ({ personId })),
    },
    {
      label: 'Partners',
      relatives: relatives.partners.map(({ personId, unionIds }) => ({
        personId,
        unionDetails: unionIds.map((unionId) => {
          const union = unions[unionId]
          return `${formatUnionStatus(union.status)} · ${union.startDate} - ${union.endDate ?? 'ongoing'}`
        }),
      })),
    },
    {
      label: 'Children',
      relatives: relatives.childIds.map((personId) => ({ personId })),
    },
  ].filter(({ relatives: groupRelatives }) => groupRelatives.length > 0)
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
            {person.birthDate && (
              <Text c="dimmed">Born {person.birthDate}</Text>
            )}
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
        {relativeGroups.map(({ label, relatives: groupRelatives }) => (
          <PersonRelativeGroup
            key={label}
            label={label}
            onSelectPerson={onSelectPerson}
            people={people}
            relatives={groupRelatives}
          />
        ))}
      </Stack>
    </Drawer>
  )
}
