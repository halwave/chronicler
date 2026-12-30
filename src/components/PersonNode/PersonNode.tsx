import type { JSX } from 'react'
import { type NodeProps } from '@xyflow/react'
import { Group, Paper, Stack, Text } from '@mantine/core'
import type { PersonGraphNode } from '../../types/graph.ts'
import { PersonAvatar } from '../PersonAvatar/PersonAvatar.tsx'
import { GraphNodeHandles } from '../FamilyGraph/GraphNodeHandles.tsx'

export function PersonNode({ data, selected }: NodeProps<PersonGraphNode>): JSX.Element {
  const { person } = data
  const birthYear = person.birthDate.slice(0, 4)
  const deathYear = person.deathDate?.slice(0, 4)
  const lifeYears = deathYear ? `${birthYear}-${deathYear}` : `Born ${birthYear}`

  return (
    <Paper
      component="article"
      h="100%"
      p="sm"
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
        <PersonAvatar name={person.name} size="small" url={data.avatarUrl} />
        <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
          <Text fw={600} size="sm" truncate>
            {person.name}
          </Text>
          <Text c="dimmed" size="xs">
            {lifeYears}
          </Text>
        </Stack>
      </Group>
    </Paper>
  )
}
