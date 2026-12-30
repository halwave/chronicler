import { describe, expect, it } from 'vitest'
import sampleFamily from '../../sample-data/sample-family.json'
import {
  parseFamilyJson,
  validateFamilyInput,
} from '../data/loader.ts'
import { validateFamilySchema } from './schemaValidator.ts'

describe('family validation', () => {
  it('accepts the sample family without warnings', () => {
    const result = validateFamilyInput(sampleFamily)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.warnings).toEqual([])
      expect(result.data.people.p1.primaryOccupation).toBe('Machinist')
      expect(result.data.people.p1.birthLocation).toBe('Kingston, Ontario, Canada')
      expect(result.data.people.p1.secondaryOccupations).toEqual([
        'Garden center owner',
      ])
    }
  })

  it('accepts foster parent links', () => {
    const input = {
      ...sampleFamily,
      parentLinks: [
        ...sampleFamily.parentLinks,
        { parentId: 'p2', childId: 'p7', kind: 'foster' },
      ],
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(true)
  })

  it('omits a malformed person during schema validation with a warning', () => {
    const input = {
      ...sampleFamily,
      people: { ...sampleFamily.people, p99: { id: 'p99', name: 'Incomplete' } },
    }

    const result = validateFamilySchema(input)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.people).not.toHaveProperty('p99')
      expect(result.warnings.some((warning) => warning.path.startsWith('people.p99'))).toBe(true)
    }
  })

  it('preserves arbitrary person IDs as own record keys', () => {
    const input = {
      ...sampleFamily,
      people: {
        ...sampleFamily.people,
        ['__proto__']: {
          id: '__proto__',
          name: 'Prototype Key',
          birthDate: '2000-01-01',
        },
      },
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(Object.hasOwn(result.data.people, '__proto__')).toBe(true)
    }
  })

  it('rejects a dangling person reference during data validation', () => {
    const input = {
      ...sampleFamily,
      parentLinks: sampleFamily.parentLinks.map((link, index) =>
        index === 0 ? { ...link, parentId: 'missing' } : link,
      ),
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContainEqual({
        path: 'parentLinks.0.parentId',
        message: 'Unknown parent id "missing".',
      })
    }
  })

  it('treats inherited property names as unknown union IDs', () => {
    const input = {
      ...sampleFamily,
      parentLinks: sampleFamily.parentLinks.map((link, index) =>
        index === 0 ? { ...link, unionId: 'toString' } : link,
      ),
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContainEqual({
        path: 'parentLinks.0.unionId',
        message: 'Unknown union id "toString".',
      })
    }
  })

  it('rejects parent-child cycles', () => {
    const input = {
      ...sampleFamily,
      parentLinks: [
        ...sampleFamily.parentLinks,
        { parentId: 'p3', childId: 'p1', kind: 'adopted' },
      ],
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors.some((error) => error.message.includes('cycles'))).toBe(true)
    }
  })

  it('rejects duplicate parent links', () => {
    const input = {
      ...sampleFamily,
      parentLinks: [...sampleFamily.parentLinks, sampleFamily.parentLinks[0]],
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors.some((error) => error.message.includes('Duplicate parent-child'))).toBe(true)
    }
  })

  it('rejects impossible dates and overlapping unions', () => {
    const invalidBirthAndDeath = {
      ...sampleFamily,
      people: {
        ...sampleFamily.people,
        p1: { ...sampleFamily.people.p1, birthDate: '2019-01-01' },
      },
    }

    const dateResult = validateFamilyInput(invalidBirthAndDeath)
    expect(dateResult.success).toBe(false)
    if (!dateResult.success) {
      expect(dateResult.errors.some((error) => error.path === 'people.p1.deathDate')).toBe(true)
    }

    const overlappingUnions = {
      ...sampleFamily,
      unions: {
        ...sampleFamily.unions,
        u2: { ...sampleFamily.unions.u2, endDate: '2006-09-23' },
      },
    }

    const overlapResult = validateFamilyInput(overlappingUnions)
    expect(overlapResult.success).toBe(false)
    if (!overlapResult.success) {
      expect(overlapResult.errors.some((error) => error.message.includes('overlaps'))).toBe(true)
    }
  })

  it('rejects unknown union statuses during schema validation', () => {
    const input = {
      ...sampleFamily,
      unions: {
        ...sampleFamily.unions,
        u2: { ...sampleFamily.unions.u2, status: 'engaged' },
      },
    }

    const result = validateFamilySchema(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors.some((error) => error.path === 'unions.u2.status')).toBe(true)
    }
  })

  it('warns for malformed links with valid references', () => {
    const input = {
      ...sampleFamily,
      parentLinks: [
        ...sampleFamily.parentLinks,
        { parentId: 'p1', childId: 'p2', kind: 'unsupported' },
      ],
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(
        result.warnings.some(
          (warning) => warning.path === `parentLinks.${sampleFamily.parentLinks.length}.kind`,
        ),
      ).toBe(true)
    }
  })

  it('rejects dangling references even when a parent link is malformed', () => {
    const input = {
      ...sampleFamily,
      parentLinks: [
        ...sampleFamily.parentLinks,
        { parentId: 'missing', childId: 'p2', kind: 'unsupported' },
      ],
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContainEqual({
        path: `parentLinks.${sampleFamily.parentLinks.length}.parentId`,
        message: 'Unknown parent id "missing".',
      })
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
