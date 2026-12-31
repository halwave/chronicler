import type { JSX } from 'react'
import { Container, Paper, Stack, Text, Title } from '@mantine/core'
import { FamilyGraph } from './components/FamilyGraph/FamilyGraph.tsx'
import { FamilyNotifications } from './components/FamilyNotifications/FamilyNotifications.tsx'
import { LocalDataControls } from './components/LocalDataControls/LocalDataControls.tsx'
import { PersonDetails } from './components/PersonDetails/PersonDetails.tsx'
import { useFamilyWorkspace } from './services/family/useFamilyWorkspace.ts'
import './App.css'

function App(): JSX.Element {
  const {
    familyData,
    isStandaloneViewer,
    notice,
    onCloseSelectedPerson,
    onExportFamily,
    onFamilyFileSelected,
    onSelectedPersonChange,
    selectedPerson,
    selectedPersonId,
    selectedRelatives,
  } = useFamilyWorkspace()

  return (
    <>
      <FamilyNotifications notice={notice} />
      <Container
        component="main"
        className={
          isStandaloneViewer ? 'app-shell app-shell--standalone' : 'app-shell'
        }
        fluid={isStandaloneViewer}
        size="xl"
      >
        <Stack
          gap={isStandaloneViewer ? 0 : 'lg'}
          h={isStandaloneViewer ? '100%' : undefined}
        >
          {!isStandaloneViewer && (
            <>
              <header>
                <Text c="teal" fw={700} size="xs" tt="uppercase">
                  See your family forest for the trees
                </Text>
                <Title order={1}>Chronicler</Title>
              </header>
              <Paper p="md" radius="lg" withBorder>
                <LocalDataControls
                  canExportFamily={Boolean(familyData)}
                  onExportFamily={onExportFamily}
                  onFamilyFileSelected={onFamilyFileSelected}
                />
              </Paper>
            </>
          )}
          {familyData && (
            <>
              <FamilyGraph
                data={familyData}
                fullPage={isStandaloneViewer}
                onSelectedPersonChange={onSelectedPersonChange}
                selectedPersonId={selectedPersonId}
              />
              {selectedPerson && selectedRelatives && (
                <PersonDetails
                  onClose={onCloseSelectedPerson}
                  onSelectPerson={onSelectedPersonChange}
                  people={familyData.people}
                  person={selectedPerson}
                  relatives={selectedRelatives}
                  unions={familyData.unions}
                />
              )}
            </>
          )}
        </Stack>
      </Container>
    </>
  )
}

export default App
