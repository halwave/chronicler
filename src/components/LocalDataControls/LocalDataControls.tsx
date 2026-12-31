import type { JSX } from 'react'
import { Button, FileButton, Group } from '@mantine/core'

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
      </Group>
    </section>
  )
}
