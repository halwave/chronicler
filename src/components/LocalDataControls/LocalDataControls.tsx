import type { JSX } from 'react'
import './LocalDataControls.css'

interface LocalDataControlsProps {
  onFamilyFileSelected: (file: File) => void
  onAvatarFilesSelected: (files: File[]) => void
}

export function LocalDataControls({
  onAvatarFilesSelected,
  onFamilyFileSelected,
}: LocalDataControlsProps): JSX.Element {
  return (
    <section aria-label="Local data controls" className="local-data-controls">
      <label>
        Load family JSON
        <input
          accept=".json,application/json"
          aria-label="Load family JSON"
          onChange={(event) => {
            const file = event.currentTarget.files?.item(0)
            event.currentTarget.value = ''
            if (file) onFamilyFileSelected(file)
          }}
          type="file"
        />
      </label>
      <label>
        Select image folder
        <input
          aria-label="Select image folder"
          multiple
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? [])
            event.currentTarget.value = ''
            if (files.length > 0) onAvatarFilesSelected(files)
          }}
          type="file"
          webkitdirectory=""
        />
      </label>
    </section>
  )
}
