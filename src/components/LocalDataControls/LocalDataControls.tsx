import type { JSX } from 'react'
import { Button, FileButton, Group, Stack, Text } from '@mantine/core'

interface LocalDataControlsProps {
  onFamilyFolderSelected: (files: File[]) => void
  onExportFamily: () => void
  onForgetSavedFamily: () => void
  canExportFamily: boolean
}

export function LocalDataControls({
  onFamilyFolderSelected,
  onExportFamily,
  onForgetSavedFamily,
  canExportFamily,
}: LocalDataControlsProps): JSX.Element {
  return (
    <section aria-label="Local data controls">
      <Group align="center" gap="lg">
        <Group gap="sm">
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
          <Button
            disabled={!canExportFamily}
            onClick={onExportFamily}
            type="button"
            variant="default"
          >
            Export standalone HTML
          </Button>
          <Button
            onClick={onForgetSavedFamily}
            type="button"
            variant="subtle"
          >
            Forget saved copy
          </Button>
        </Group>
        <Stack gap={2}>
          <Text fw={600} size="sm">
            Load a family or create an offline copy
          </Text>
          <Text c="dimmed" size="sm">
            Select a folder containing one family JSON file and its relative-path
            images.
          </Text>
          <Text c="dimmed" size="xs">
            The HTML includes family details and matched photos and is not encrypted.
          </Text>
          <Text c="dimmed" size="xs">
            Forget saved copy removes browser storage but leaves the current graph open.
          </Text>
        </Stack>
      </Group>
    </section>
  )
}
