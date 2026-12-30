import { useEffect, useRef, useState, type JSX } from 'react'
import sampleFamily from '../sample-data/sample-family.json'
import { FamilyGraph } from './components/FamilyGraph/FamilyGraph.tsx'
import { LocalDataControls } from './components/LocalDataControls/LocalDataControls.tsx'
import { PersonDetails } from './components/PersonDetails/PersonDetails.tsx'
import { validateFamilyInput, type FamilyValidationResult } from './data/loader.ts'
import type { FamilyData } from './family/schema.ts'
import type { ValidationIssue } from './family/validationTypes.ts'
import { getPersonRelatives } from './functions/getPersonRelatives.ts'
import { createAvatarAssets, type AvatarAssets } from './services/createAvatarAssets.ts'
import { readFamilyFile } from './services/readFamilyFile.ts'
import './App.css'

const sampleResult: FamilyValidationResult = validateFamilyInput(sampleFamily)

interface AppNotice {
  kind: 'loading' | 'success' | 'warning' | 'error'
  message: string
  issues: ValidationIssue[]
}

function createNotice(
  kind: AppNotice['kind'],
  message: string,
  issues: ValidationIssue[] = [],
): AppNotice {
  return { kind, message, issues }
}

function describeFamily(data: FamilyData): string {
  const peopleCount = Object.keys(data.people).length
  const peopleLabel = peopleCount === 1 ? 'person' : 'people'
  return `${data.meta.title}: ${peopleCount} ${peopleLabel}`
}

const initialFamilyData: FamilyData | undefined = sampleResult.success
  ? sampleResult.data
  : undefined
const initialNotice: AppNotice = sampleResult.success
  ? createNotice(
      sampleResult.warnings.length > 0 ? 'warning' : 'success',
      `${describeFamily(sampleResult.data)} loaded.`,
      sampleResult.warnings,
    )
  : createNotice('error', 'Sample data validation failed.', sampleResult.errors)

function App(): JSX.Element {
  const [familyData, setFamilyData] = useState<FamilyData | undefined>(initialFamilyData)
  const [familyNotice, setFamilyNotice] = useState<AppNotice>(initialNotice)
  const [assetNotice, setAssetNotice] = useState<AppNotice | undefined>()
  const [avatarUrls, setAvatarUrls] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  )
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null)
  const avatarObjectUrls = useRef<string[]>([])
  const importRequestId = useRef<number>(0)

  useEffect(
    () => () => {
      for (const objectUrl of avatarObjectUrls.current) {
        URL.revokeObjectURL(objectUrl)
      }
    },
    [],
  )

  function handleFamilyFileSelected(file: File): void {
    const requestId = importRequestId.current + 1
    importRequestId.current = requestId
    setFamilyNotice(createNotice('loading', `Reading ${file.name}...`))

    void readFamilyFile(file).then((result) => {
      if (requestId !== importRequestId.current) return

      if (!result.success) {
        setFamilyNotice(
          createNotice(
            'error',
            `Could not load ${file.name}; the current graph was kept.`,
            [...result.errors, ...result.warnings],
          ),
        )
        return
      }

      setFamilyData(result.data)
      setSelectedPersonId(null)
      setFamilyNotice(
        createNotice(
          result.warnings.length > 0 ? 'warning' : 'success',
          `${describeFamily(result.data)} loaded from ${file.name}.`,
          result.warnings,
        ),
      )
    })
  }

  function handleAvatarFilesSelected(files: File[]): void {
    let nextAssets: AvatarAssets
    try {
      nextAssets = createAvatarAssets(files)
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error)
      setAssetNotice(createNotice('error', `Could not load image folder: ${message}`))
      return
    }

    if (nextAssets.avatarUrls.size === 0) {
      setAssetNotice(
        createNotice(
          'error',
          'No folder-relative image paths were found; the current images were kept.',
        ),
      )
      return
    }

    for (const objectUrl of avatarObjectUrls.current) {
      URL.revokeObjectURL(objectUrl)
    }
    avatarObjectUrls.current = nextAssets.objectUrls
    setAvatarUrls(nextAssets.avatarUrls)
    setAssetNotice(
      createNotice(
        'success',
        `Loaded ${nextAssets.avatarUrls.size} image assets. Avatar paths match exactly.`,
      ),
    )
  }

  function renderNotice(notice: AppNotice): JSX.Element {
    const isError = notice.kind === 'error'
    const className = `app-notice app-notice--${notice.kind}`

    return (
      <div
        className={className}
        role={isError ? 'alert' : 'status'}
      >
        <p>{notice.message}</p>
        {notice.issues.length > 0 && (
          <ul>
            {notice.issues.map((issue, index) => (
              <li key={`${issue.path}-${index}`}>
                {issue.path}: {issue.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  const selectedPerson =
    familyData && selectedPersonId ? familyData.people[selectedPersonId] : undefined
  const selectedRelatives =
    familyData && selectedPerson
      ? getPersonRelatives(familyData, selectedPerson.id)
      : undefined
  const selectedAvatarUrl =
    selectedPerson?.avatar ? avatarUrls.get(selectedPerson.avatar) : undefined

  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>Chronicler</h1>
        <p>{familyData ? `${describeFamily(familyData)}.` : 'No usable family data is loaded.'}</p>
      </header>
      <LocalDataControls
        onAvatarFilesSelected={handleAvatarFilesSelected}
        onFamilyFileSelected={handleFamilyFileSelected}
      />
      <div className="app-notices">
        {renderNotice(familyNotice)}
        {assetNotice && renderNotice(assetNotice)}
      </div>
      {familyData && (
        <div className="app-workspace">
          <FamilyGraph
            avatarUrls={avatarUrls}
            data={familyData}
            onSelectedPersonChange={setSelectedPersonId}
            selectedPersonId={selectedPersonId}
          />
          {selectedPerson && selectedRelatives && (
            <PersonDetails
              avatarUrl={selectedAvatarUrl}
              onClose={() => setSelectedPersonId(null)}
              onSelectPerson={setSelectedPersonId}
              person={selectedPerson}
              relatives={selectedRelatives}
            />
          )}
        </div>
      )}
    </main>
  )
}

export default App
