import type { JSX } from 'react'
import { type NodeProps } from '@xyflow/react'
import { Group, Paper, Stack, Text } from '@mantine/core'
import type { PersonGraphNode } from '../../services/familyGraph/graphTypes.ts'
import { PersonAvatar } from '../PersonAvatar/PersonAvatar.tsx'
import { GraphNodeHandles } from '../FamilyGraph/GraphNodeHandles.tsx'

function getLifeYearsLabel(
  birthDate?: string,
  deathDate?: string,
): string | undefined {
  const birthYear = birthDate?.slice(0, 4)
  const deathYear = deathDate?.slice(0, 4)

  if (birthYear && deathYear) return `${birthYear}-${deathYear}`
  if (birthYear) return `Born ${birthYear}`
  if (deathYear) return `Died ${deathYear}`
  return undefined
}

export function PersonNode({ data, selected }: NodeProps<PersonGraphNode>): JSX.Element {
  const { person } = data
  const lifeYears = getLifeYearsLabel(person.birthDate, person.deathDate)

  return (
    <Paper
      component="article"
      h="100%"
      p="xs"
      radius="lg"
      shadow="sm"
      style={
        selected
          ? {
              outline: '2px solid var(--mantine-primary-color-filled)',
              outlineOffset: 2,
            }
          : undefined
      }
      withBorder
      w="100%"
    >
      <GraphNodeHandles includePartnerHandles />
      <Group align="center" gap="sm" wrap="nowrap">
        <PersonAvatar name={person.name} size="small" />
        <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
          <Text fw={600} size="sm" truncate>
            {person.name}
          </Text>
          {lifeYears && (
            <Text c="dimmed" size="xs">
              {lifeYears}
            </Text>
          )}
        </Stack>
      </Group>
    </Paper>
  )
}
