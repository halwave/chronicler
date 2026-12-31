import { describe, expect, it } from 'vitest'
import { getSampleFamilyData } from './sampleFamily.ts'

const sampleFamilyData = getSampleFamilyData()
import { getPersonRelatives } from './getPersonRelatives.ts'

describe('get person relatives', () => {
  it('returns unique parents, partners, and children', () => {
    const relatives = getPersonRelatives(sampleFamilyData, 'p3')

    expect(relatives.biologicalParentIds).toEqual(['p1', 'p2'])
    expect(relatives.otherParentIds).toEqual([])
    expect(relatives.partners).toEqual([
      { personId: 'p4', unionIds: ['u2'] },
      { personId: 'p5', unionIds: ['u3'] },
    ])
    expect(relatives.childIds).toEqual(['p6', 'p7'])
  })

  it('separates biological parents from other parent relationships', () => {
    const familyWithFosterParent = {
      ...sampleFamilyData,
      parentGroups: sampleFamilyData.parentGroups.map((group) =>
        group.childId === 'p6' &&
        group.parents.some((parent) => parent.parentId === 'p5')
          ? {
              ...group,
              parents: group.parents.map((parent) =>
                parent.parentId === 'p5'
                  ? { ...parent, kind: 'foster' as const }
                  : parent,
              ),
            }
          : group,
      ),
    }
    const relatives = getPersonRelatives(familyWithFosterParent, 'p6')

    expect(relatives.biologicalParentIds).toEqual(['p3', 'p4'])
    expect(relatives.otherParentIds).toEqual(['p5', 'p9'])
  })
})
