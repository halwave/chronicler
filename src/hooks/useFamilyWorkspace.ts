import { useCallback, useReducer, useRef } from 'react'
import type { FamilyData, Person } from '../family/schema.ts'
import type { PersonRelatives } from '../functions/getPersonRelatives.ts'
import { getPersonRelatives } from '../functions/getPersonRelatives.ts'
import type { FamilyNotice, PublishFamilyNotice } from '../types/familyNotice.ts'
import { toValidationIssue } from '../services/errorService.ts'
import { readFamilyFile } from '../services/readFamilyFile.ts'
import {
  createStandaloneFamilyHtml,
  downloadStandaloneFamily,
  loadDevelopmentStandaloneTemplate,
} from '../services/standaloneFamily.ts'
import { useFamilyRestoration } from './familyWorkspace/useFamilyRestoration.ts'
import {
  familyWorkspaceReducer,
  isStandaloneViewer,
  initialFamilyWorkspaceState,
} from './familyWorkspace/workspaceState.ts'
import { describeFamily, sampleData } from './familyWorkspace/workspaceUtils.ts'

export interface FamilyWorkspace {
  familyData: FamilyData | undefined
  isStandaloneViewer: boolean
  selectedPersonId: string | null
  selectedPerson: Person | undefined
  selectedRelatives: PersonRelatives | undefined
  notice: FamilyNotice | undefined
  onFamilyFileSelected: (file: File | null) => void
  onExportFamily: () => void
  onSelectedPersonChange: (personId: string | null) => void
  onCloseSelectedPerson: () => void
}

export function useFamilyWorkspace(): FamilyWorkspace {
  const [state, dispatch] = useReducer(
    familyWorkspaceReducer,
    initialFamilyWorkspaceState,
  )
  const importRequestId = useRef(0)
  const noticeId = useRef(0)

  const publishNotice = useCallback<PublishFamilyNotice>(
    (
      kind: FamilyNotice['kind'],
      message: string,
      issues: FamilyNotice['issues'] = [],
    ): void => {
      noticeId.current += 1
      dispatch({
        type: 'notice-changed',
        notice: { id: noticeId.current, kind, message, issues },
      })
    },
    [],
  )

  useFamilyRestoration({
    dispatch,
    publishNotice,
  })

  const onFamilyFileSelected = useCallback(
    (file: File | null): void => {
      if (!file) return

      const requestId = importRequestId.current + 1
      importRequestId.current = requestId
      if (!state.familyData && sampleData) {
        dispatch({ type: 'family-loaded', data: sampleData })
      }
      publishNotice('loading', `Reading ${file.name}...`)

      void (async () => {
        const result = await readFamilyFile(file)
        if (requestId !== importRequestId.current) return

        if (!result.success) {
          publishNotice(
            'error',
            'Could not load the selected JSON; the current graph was kept.',
            [...result.errors, ...result.warnings],
          )
          return
        }

        dispatch({ type: 'family-loaded', data: result.data })
        publishNotice(
          result.warnings.length > 0 ? 'warning' : 'success',
          `Loaded ${describeFamily(result.data)} from ${file.name}.`,
          result.warnings,
        )
      })()
    },
    [dispatch, publishNotice, state.familyData],
  )
  const onExportFamily = useCallback((): void => {
    const familyData = state.familyData
    if (!familyData) return

    void (async () => {
      try {
        const templateHtml = import.meta.env.DEV
          ? await loadDevelopmentStandaloneTemplate()
          : document.documentElement.outerHTML
        const html = await createStandaloneFamilyHtml(
          templateHtml,
          familyData,
        )
        downloadStandaloneFamily(html, familyData.meta.title)
        publishNotice(
          'success',
          `Exported ${describeFamily(familyData)} as a standalone HTML file.`,
        )
      } catch (error: unknown) {
        publishNotice('error', 'Could not export the standalone family file.', [
          toValidationIssue(
            error,
            'export',
            'The standalone family file could not be created.',
          ),
        ])
      }
    })()
  }, [publishNotice, state.familyData])

  const selectedPerson =
    state.familyData && state.selectedPersonId
      ? state.familyData.people[state.selectedPersonId]
      : undefined
  const selectedRelatives =
    state.familyData && selectedPerson
      ? getPersonRelatives(state.familyData, selectedPerson.id)
      : undefined
  return {
    familyData: state.familyData,
    isStandaloneViewer,
    selectedPersonId: state.selectedPersonId,
    selectedPerson,
    selectedRelatives,
    notice: state.notice,
    onFamilyFileSelected,
    onExportFamily,
    onSelectedPersonChange: (personId) =>
      dispatch({ type: 'selected-person-changed', personId }),
    onCloseSelectedPerson: () =>
      dispatch({ type: 'selected-person-changed', personId: null }),
  }
}
