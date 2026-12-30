import { describe, expect, it } from 'vitest'
import sampleFamily from '../../sample-data/sample-family.json'
import { validateFamilyInput } from '../data/loader.ts'
import { getPersonRelatives } from './getPersonRelatives.ts'

const validation = validateFamilyInput(sampleFamily)
if (!validation.success) throw new Error('Sample family data must be valid.')

describe('get person relatives', () => {
  it('returns unique parents, partners, and children', () => {
    const relatives = getPersonRelatives(validation.data, 'p3')

    expect(relatives.parents.map((person) => person.id)).toEqual(['p1', 'p2'])
    expect(relatives.partners.map((person) => person.id)).toEqual(['p4', 'p5'])
    expect(relatives.children.map((person) => person.id)).toEqual(['p6', 'p7'])
  })
})
