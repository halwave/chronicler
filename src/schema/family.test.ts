import { describe, expect, it } from 'vitest'
import sampleFamily from '../../sample-data/sample-family.json'
import { parseFamilyJson } from '../data/familyLoader.ts'
import { validateFamilyData } from './family.ts'

function cloneSample(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(sampleFamily)) as Record<string, unknown>
}

function peopleOf(input: Record<string, unknown>): Record<string, Record<string, unknown>> {
  return input.people as Record<string, Record<string, unknown>>
}

function unionsOf(input: Record<string, unknown>): Record<string, Record<string, unknown>> {
  return input.unions as Record<string, Record<string, unknown>>
}

function linksOf(input: Record<string, unknown>): Record<string, unknown>[] {
  return input.parentLinks as Record<string, unknown>[]
}

describe('family data validation', () => {
  it('accepts the sample family without warnings', () => {
    const result = validateFamilyData(sampleFamily)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.warnings).toEqual([])
    }
  })

  it('omits a malformed person and reports a warning', () => {
    const input = cloneSample()
    peopleOf(input).p99 = { id: 'p99', name: 'Incomplete' }

    const result = validateFamilyData(input)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.people).not.toHaveProperty('p99')
      expect(result.warnings.some((warning) => warning.path.startsWith('people.p99'))).toBe(true)
    }
  })

  it('rejects dangling person references', () => {
    const input = cloneSample()
    linksOf(input)[0].parentId = 'missing'

    const result = validateFamilyData(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors.some((error) => error.message.includes('does not reference a usable person'))).toBe(true)
    }
  })

  it('rejects parent-child cycles', () => {
    const input = cloneSample()
    linksOf(input).push({ parentId: 'p3', childId: 'p1', kind: 'adopted' })

    const result = validateFamilyData(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors.some((error) => error.message.includes('cycles'))).toBe(true)
    }
  })

  it('rejects duplicate parent links', () => {
    const input = cloneSample()
    linksOf(input).push({ ...linksOf(input)[0] })

    const result = validateFamilyData(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors.some((error) => error.message.includes('Duplicate parent-child'))).toBe(true)
    }
  })

  it('rejects impossible dates and overlapping unions', () => {
    const invalidBirthAndDeath = cloneSample()
    const people = peopleOf(invalidBirthAndDeath)
    people.p1.birthDate = '2019-01-01'

    const dateResult = validateFamilyData(invalidBirthAndDeath)
    expect(dateResult.success).toBe(false)
    if (!dateResult.success) {
      expect(dateResult.errors.some((error) => error.message.includes('death date'))).toBe(true)
    }

    const overlappingUnions = cloneSample()
    unionsOf(overlappingUnions).u2.endDate = '2006-09-23'

    const overlapResult = validateFamilyData(overlappingUnions)
    expect(overlapResult.success).toBe(false)
    if (!overlapResult.success) {
      expect(overlapResult.errors.some((error) => error.message.includes('overlaps'))).toBe(true)
    }
  })

  it('rejects unsupported schema versions', () => {
    const input = cloneSample()
    const meta = input.meta as Record<string, unknown>
    meta.schemaVersion = '2.0'

    const result = validateFamilyData(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors.some((error) => error.path === 'meta.schemaVersion')).toBe(true)
    }
  })

  it('returns a readable error for malformed JSON', () => {
    const result = parseFamilyJson('{')

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors[0].path).toBe('json')
      expect(result.errors[0].message).toContain('Invalid JSON')
    }
  })
})
