import { useCallback, useReducer, useRef } from 'react'
import type { FamilyData, Person } from '../family/schema.ts'
import type { PersonRelatives } from '../functions/getPersonRelatives.ts'
import { getPersonRelatives } from '../functions/getPersonRelatives.ts'
import type { ValidationIssue } from '../family/validationTypes.ts'
import type { FamilyNotice } from '../types/familyNotice.ts'
import { useFamilyExport } from './familyWorkspace/useFamilyExport.ts'
import { useFamilyImport } from './familyWorkspace/useFamilyImport.ts'
import { useFamilyRestoration } from './familyWorkspace/useFamilyRestoration.ts'
import {
  familyWorkspaceReducer,
  initialFamilyWorkspaceState,
} from './familyWorkspace/workspaceState.ts'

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

  const publishNotice = useCallback(
    (
      kind: FamilyNotice['kind'],
      message: string,
      issues: ValidationIssue[] = [],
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

  const onFamilyFileSelected = useFamilyImport({
    dispatch,
    hasFamilyData: Boolean(state.familyData),
    importRequestIdRef: importRequestId,
    publishNotice,
  })
  const onExportFamily = useFamilyExport({
    familyData: state.familyData,
    publishNotice,
  })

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
    isStandaloneViewer: state.isStandaloneViewer,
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
