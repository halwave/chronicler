import type { FamilyData } from '../../family/schema.ts'
import type { FamilyNotice } from '../../types/familyNotice.ts'
import { STANDALONE_FAMILY_ELEMENT_ID } from '../../services/standaloneFamily.ts'

export interface FamilyWorkspaceState {
  familyData: FamilyData | undefined
  isStandaloneViewer: boolean
  selectedPersonId: string | null
  notice: FamilyNotice | undefined
}

export type FamilyWorkspaceAction =
  | { type: 'family-loaded'; data: FamilyData }
  | { type: 'sample-fallback'; data: FamilyData | undefined }
  | { type: 'standalone-mode-changed'; isStandaloneViewer: boolean }
  | { type: 'selected-person-changed'; personId: string | null }
  | { type: 'notice-changed'; notice: FamilyNotice }

export const initialFamilyWorkspaceState: FamilyWorkspaceState = {
  familyData: undefined,
  isStandaloneViewer:
    typeof document !== 'undefined' &&
    Boolean(
      document
        .getElementById(STANDALONE_FAMILY_ELEMENT_ID)
        ?.textContent?.trim(),
    ),
  selectedPersonId: null,
  notice: undefined,
}

export function familyWorkspaceReducer(
  state: FamilyWorkspaceState,
  action: FamilyWorkspaceAction,
): FamilyWorkspaceState {
  switch (action.type) {
    case 'family-loaded':
      return {
        ...state,
        familyData: action.data,
        selectedPersonId: null,
      }
    case 'sample-fallback':
      return {
        ...state,
        familyData: action.data,
        selectedPersonId: null,
      }
    case 'standalone-mode-changed':
      return { ...state, isStandaloneViewer: action.isStandaloneViewer }
    case 'selected-person-changed':
      return { ...state, selectedPersonId: action.personId }
    case 'notice-changed':
      return { ...state, notice: action.notice }
  }
}
