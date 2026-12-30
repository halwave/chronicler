import { describe, expect, it } from 'vitest'
import { sampleFamilyData } from '../test/sampleFamily.ts'
import { getPersonRelatives } from './getPersonRelatives.ts'

describe('get person relatives', () => {
  it('returns unique parents, partners, and children', () => {
    const relatives = getPersonRelatives(sampleFamilyData, 'p3')

    expect(relatives.biologicalParents.map((person) => person.id)).toEqual([
      'p1',
      'p2',
    ])
    expect(relatives.otherParents).toEqual([])
    expect(relatives.partners.map((person) => person.id)).toEqual(['p4', 'p5'])
    expect(relatives.children.map((person) => person.id)).toEqual(['p6', 'p7'])
  })

  it('separates biological parents from other parent relationships', () => {
    const familyWithFosterParent = {
      ...sampleFamilyData,
      parentLinks: sampleFamilyData.parentLinks.map((link) =>
        link.parentId === 'p5' && link.childId === 'p6'
          ? { ...link, kind: 'foster' as const }
          : link,
      ),
    }
    const relatives = getPersonRelatives(familyWithFosterParent, 'p6')

    expect(relatives.biologicalParents.map((person) => person.id)).toEqual([
      'p3',
      'p4',
    ])
    expect(
      relatives.otherParents.map(({ person, kind }) => [person.id, kind]),
    ).toEqual([
      ['p5', 'foster'],
      ['p9', 'step'],
    ])
  })
})
