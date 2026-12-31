import type { FamilyData } from '../../family/schema.ts'
import type { FamilyNotice } from '../../types/familyNotice.ts'
import { getEmbeddedFamilyText } from '../../services/standaloneFamily.ts'

export const isStandaloneViewer = Boolean(getEmbeddedFamilyText())

export interface FamilyWorkspaceState {
  familyData: FamilyData | undefined
  selectedPersonId: string | null
  notice: FamilyNotice | undefined
}

export type FamilyWorkspaceAction =
  | { type: 'family-loaded'; data: FamilyData }
  | { type: 'selected-person-changed'; personId: string | null }
  | { type: 'notice-changed'; notice: FamilyNotice }

export const initialFamilyWorkspaceState: FamilyWorkspaceState = {
  familyData: undefined,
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
    case 'selected-person-changed':
      return { ...state, selectedPersonId: action.personId }
    case 'notice-changed':
      return { ...state, notice: action.notice }
  }
}
