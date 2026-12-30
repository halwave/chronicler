import { useEffect, useRef, useState, type JSX } from 'react'
import sampleFamily from '../sample-data/sample-family.json'
import { Alert, Badge, Container, Group, List, Paper, Stack, Text, Title } from '@mantine/core'
import { FamilyGraph } from './components/FamilyGraph/FamilyGraph.tsx'
import { LocalDataControls } from './components/LocalDataControls/LocalDataControls.tsx'
import { PersonDetails } from './components/PersonDetails/PersonDetails.tsx'
import { validateFamilyInput, type FamilyValidationResult } from './data/loader.ts'
import type { FamilyData } from './family/schema.ts'
import type { ValidationIssue } from './family/validationTypes.ts'
import { getPersonRelatives } from './functions/getPersonRelatives.ts'
import { revokeAvatarUrls } from './services/createAvatarAssets.ts'
import { readFamilyFolder } from './services/readFamilyFolder.ts'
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
  const [avatarUrls, setAvatarUrls] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  )
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null)
  const avatarObjectUrls = useRef<string[]>([])
  const importRequestId = useRef<number>(0)

  useEffect(
    () => () => revokeAvatarUrls(avatarObjectUrls.current),
    [],
  )

  function handleFamilyFolderSelected(files: File[]): void {
    const requestId = importRequestId.current + 1
    importRequestId.current = requestId
    setFamilyNotice(createNotice('loading', 'Reading family folder...'))

    void readFamilyFolder(files).then((result) => {
      if (requestId !== importRequestId.current) {
        if (result.success) revokeAvatarUrls(result.assets.objectUrls)
        return
      }

      if (!result.success) {
        setFamilyNotice(
          createNotice(
            'error',
            'Could not load the selected folder; the current graph was kept.',
            [...result.errors, ...result.warnings],
          ),
        )
        return
      }

      revokeAvatarUrls(avatarObjectUrls.current)
      avatarObjectUrls.current = result.assets.objectUrls
      setAvatarUrls(result.assets.avatarUrls)
      setFamilyData(result.data)
      setSelectedPersonId(null)
      setFamilyNotice(
        createNotice(
          result.warnings.length > 0 ? 'warning' : 'success',
          `${describeFamily(result.data)} loaded from ${result.familyFileName} with ${result.assets.avatarUrls.size} matching photos.`,
          result.warnings,
        ),
      )
    }).catch((error: unknown) => {
      if (requestId !== importRequestId.current) return
      const message = error instanceof Error ? error.message : String(error)
      setFamilyNotice(
        createNotice(
          'error',
          `Could not read the selected folder; the current graph was kept.`,
          [{ path: 'familyFolder', message }],
        ),
      )
    })
  }

  function renderNotice(notice: AppNotice): JSX.Element {
    const isError = notice.kind === 'error'
    const color = {
      error: 'red',
      loading: 'blue',
      success: 'teal',
      warning: 'yellow',
    }[notice.kind]

    return (
      <Alert
        color={color}
        role={isError ? 'alert' : 'status'}
        title={notice.kind === 'error' ? 'Could not load family data' : undefined}
        variant="light"
      >
        <Text size="sm">{notice.message}</Text>
        {notice.issues.length > 0 && (
          <List mt="xs" size="sm">
            {notice.issues.map((issue, index) => (
              <List.Item key={`${issue.path}-${index}`}>
                {issue.path}: {issue.message}
              </List.Item>
            ))}
          </List>
        )}
      </Alert>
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
    <Container component="main" className="app-shell" size="xl">
      <Stack gap="lg">
        <header className="app-header">
          <Group align="flex-start" justify="space-between">
            <Stack gap={4}>
              <Text c="teal" fw={700} size="xs" tt="uppercase">
                Private family graph
              </Text>
              <Title order={1}>Chronicler</Title>
              <Text c="dimmed">
                {familyData
                  ? describeFamily(familyData)
                  : 'No usable family data is loaded.'}
              </Text>
            </Stack>
            <Badge color="teal" mt="xs" variant="light">
              Local only
            </Badge>
          </Group>
        </header>
        <Paper p="md" radius="lg" withBorder>
          <LocalDataControls onFamilyFolderSelected={handleFamilyFolderSelected} />
        </Paper>
        {renderNotice(familyNotice)}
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
      </Stack>
    </Container>
  )
}

export default App
