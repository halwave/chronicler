import { describe, expect, it } from 'vitest'
import { sampleFamilyData } from '../../test/sampleFamily.ts'
import {
  familyWorkspaceReducer,
  initialFamilyWorkspaceState,
} from './workspaceState.ts'

describe('family workspace state', () => {
  it('replaces family data and clears selection', () => {
    const state = {
      ...initialFamilyWorkspaceState,
      selectedPersonId: 'p1',
    }

    const nextState = familyWorkspaceReducer(state, {
      type: 'family-loaded',
      data: sampleFamilyData,
    })

    expect(nextState.familyData).toBe(sampleFamilyData)
    expect(nextState.selectedPersonId).toBeNull()
  })

  it('uses the sample family on fallback', () => {
    const state = {
      ...initialFamilyWorkspaceState,
      selectedPersonId: 'p1',
    }

    const nextState = familyWorkspaceReducer(state, {
      type: 'sample-fallback',
      data: sampleFamilyData,
    })

    expect(nextState.familyData).toBe(sampleFamilyData)
    expect(nextState.selectedPersonId).toBeNull()
  })
})
