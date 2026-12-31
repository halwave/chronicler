import type { JSX } from 'react'
import { Button, FileButton, Group, Stack, Text } from '@mantine/core'

interface LocalDataControlsProps {
  onFamilyFileSelected: (file: File | null) => void
  onExportFamily: () => void
  canExportFamily: boolean
}

export function LocalDataControls({
  onFamilyFileSelected,
  onExportFamily,
  canExportFamily,
}: LocalDataControlsProps): JSX.Element {
  return (
    <section aria-label="Local data controls">
      <Group align="center" gap="lg">
        <Group gap="sm">
          <FileButton
            accept=".json,application/json"
            onChange={onFamilyFileSelected}
          >
            {({ onClick }) => (
              <Button onClick={onClick} size="md">
                Choose family JSON
              </Button>
            )}
          </FileButton>
          <Button
            disabled={!canExportFamily}
            onClick={onExportFamily}
            type="button"
            variant="default"
          >
            Export standalone HTML
          </Button>
        </Group>
        <Stack gap={2}>
          <Text fw={600} size="sm">
            Load a family or export an offline copy
          </Text>
          <Text c="dimmed" size="sm">
            Select one valid family JSON file. Photos are not required.
          </Text>
          <Text c="dimmed" size="xs">
            The HTML includes family details and is not encrypted.
          </Text>
          <Text c="dimmed" size="xs">
            Imported data is not saved in this browser; select the JSON again
            after reloading.
          </Text>
        </Stack>
      </Group>
    </section>
  )
}
