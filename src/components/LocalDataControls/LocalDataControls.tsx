import type { JSX } from 'react'
import { Button, Group, Stack, Text, FileButton } from '@mantine/core'

interface LocalDataControlsProps {
  onFamilyFolderSelected: (files: File[]) => void
}

export function LocalDataControls({
  onFamilyFolderSelected,
}: LocalDataControlsProps): JSX.Element {
  return (
    <section aria-label="Local data controls">
      <Group align="center" gap="lg">
        <FileButton
          multiple
          onChange={onFamilyFolderSelected}
          inputProps={{ webkitdirectory: '' }}
        >
          {({ onClick }) => (
            <Button onClick={onClick} size="md">
              Choose family folder
            </Button>
          )}
        </FileButton>
        <Stack gap={2}>
          <Text fw={600} size="sm">
            Load a family and its photos together
          </Text>
          <Text c="dimmed" size="sm">
            Select a folder containing one family JSON file and its relative-path images.
          </Text>
        </Stack>
      </Group>
    </section>
  )
}
