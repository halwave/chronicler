import { describe, expect, it } from 'vitest'
import sampleFamily from '../../../sample-data/sample-family.json'
import {
  parseFamilyJson,
  validateFamilyInput,
} from './loader.ts'
import { validateFamilySchema } from './schemaValidator.ts'

describe('family validation', () => {
  it('accepts the sample family without warnings', () => {
    const result = validateFamilyInput(sampleFamily)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.warnings).toEqual([])
      expect(result.data.people.p1).not.toHaveProperty('id')
      expect(result.data.unions.u1).not.toHaveProperty('id')
      expect(result.data.people.p1.primaryOccupation).toBe('Machinist')
      expect(result.data.people.p1.birthLocation).toBe('Kingston, Ontario, Canada')
      expect(result.data.people.p1.secondaryOccupations).toEqual([
        'Garden center owner',
      ])
    }
  })

  it('accepts foster parent relationships', () => {
    const input = {
      ...sampleFamily,
      parentGroups: [
        ...sampleFamily.parentGroups,
        {
          childId: 'p7',
          parents: [{ parentId: 'p2', kind: 'foster' }],
        },
      ],
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(true)
  })

  it('rejects the unsupported parentLinks format', () => {
    const result = validateFamilyInput({ ...sampleFamily, parentLinks: [] })

    expect(result.success).toBe(false)
  })

  it('omits a malformed person during schema validation with a warning', () => {
    const input = {
      ...sampleFamily,
      people: {
        ...sampleFamily.people,
        p99: { birthDate: '2000-01-01' },
      },
    }

    const result = validateFamilySchema(input)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.people).not.toHaveProperty('p99')
      expect(result.warnings.some((warning) => warning.path.startsWith('people.p99'))).toBe(true)
    }
  })

  it('accepts a person with no recorded birth date', () => {
    const input = {
      ...sampleFamily,
      people: {
        ...sampleFamily.people,
        p8: { ...sampleFamily.people.p8, birthDate: undefined },
      },
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.people.p8.birthDate).toBeUndefined()
      expect(result.warnings).toEqual([])
    }
  })

  it('normalizes legacy null death dates to omitted values', () => {
    const input = {
      ...sampleFamily,
      people: {
        ...sampleFamily.people,
        p2: { ...sampleFamily.people.p2, deathDate: null },
      },
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.people.p2.deathDate).toBeUndefined()
    }
  })

  it('preserves arbitrary person IDs as own record keys', () => {
    const input = {
      ...sampleFamily,
      people: {
        ...sampleFamily.people,
        ['__proto__']: {
          name: 'Prototype Key',
          birthDate: '2000-01-01',
        },
      },
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(Object.hasOwn(result.data.people, '__proto__')).toBe(true)
      expect(result.data.people['__proto__']?.name).toBe('Prototype Key')
    }
  })

  it('accepts matching legacy record IDs but drops them from normalized data', () => {
    const input = {
      ...sampleFamily,
      people: {
        ...sampleFamily.people,
        p1: { ...sampleFamily.people.p1, id: 'p1' },
      },
      unions: {
        ...sampleFamily.unions,
        u1: { ...sampleFamily.unions.u1, id: 'u1' },
      },
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.people.p1).not.toHaveProperty('id')
      expect(result.data.unions.u1).not.toHaveProperty('id')
    }
  })

  it('rejects legacy record IDs that conflict with their object keys', () => {
    const mismatchedPerson = validateFamilySchema({
      ...sampleFamily,
      people: {
        ...sampleFamily.people,
        p1: { ...sampleFamily.people.p1, id: 'other-person' },
      },
    })
    const mismatchedUnion = validateFamilySchema({
      ...sampleFamily,
      unions: {
        ...sampleFamily.unions,
        u1: { ...sampleFamily.unions.u1, id: 'other-union' },
      },
    })

    expect(mismatchedPerson.success).toBe(false)
    expect(mismatchedPerson.warnings).toContainEqual({
      path: 'people.p1.id',
      message: 'Person id must match its object key; record omitted.',
    })

    expect(mismatchedUnion.success).toBe(false)
    if (!mismatchedUnion.success) {
      expect(mismatchedUnion.errors).toContainEqual({
        path: 'unions.u1.id',
        message: 'Union id must match its object key.',
      })
    }
  })

  it('rejects a dangling person reference during data validation', () => {
    const input = {
      ...sampleFamily,
      parentGroups: sampleFamily.parentGroups.map((group, index) =>
        index === 0
          ? {
              ...group,
              parents: group.parents.map((parent, parentIndex) =>
                parentIndex === 0 ? { ...parent, parentId: 'missing' } : parent,
              ),
            }
          : group,
      ),
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContainEqual({
        path: 'parentGroups.0.parents.0.parentId',
        message: 'Unknown parent id "missing".',
      })
    }
  })

  it('treats inherited property names as unknown union IDs', () => {
    const input = {
      ...sampleFamily,
      parentGroups: sampleFamily.parentGroups.map((group, index) =>
        index === 0 ? { ...group, unionId: 'toString' } : group,
      ),
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContainEqual({
        path: 'parentGroups.0.unionId',
        message: 'Unknown union id "toString".',
      })
    }
  })

  it('requires a union parent group to include both partners', () => {
    const input = {
      ...sampleFamily,
      parentGroups: sampleFamily.parentGroups.map((group, index) =>
        index === 0
          ? {
              ...group,
              parents: group.parents.filter((parent) => parent.parentId !== 'p2'),
            }
          : group,
      ),
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContainEqual({
        path: 'parentGroups.0.parents',
        message: 'A parent group linked to union "u1" must list both partners exactly once.',
      })
    }
  })

  it('rejects parent-child cycles', () => {
    const input = {
      ...sampleFamily,
      parentGroups: [
        ...sampleFamily.parentGroups,
        {
          childId: 'p1',
          parents: [{ parentId: 'p3', kind: 'adopted' }],
        },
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
      parentGroups: [
        ...sampleFamily.parentGroups,
        sampleFamily.parentGroups[0],
      ],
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

  it('accepts a death date when the birth date is unknown', () => {
    const input = {
      ...sampleFamily,
      people: {
        ...sampleFamily.people,
        p1: {
          ...sampleFamily.people.p1,
          birthDate: undefined,
          deathDate: '2018-08-29',
        },
      },
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(true)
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

  it('warns for malformed parent relationships with valid references', () => {
    const input = {
      ...sampleFamily,
      parentGroups: [
        ...sampleFamily.parentGroups,
        {
          childId: 'p2',
          parents: [{ parentId: 'p1', kind: 'unsupported' }],
        },
      ],
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(
        result.warnings.some(
          (warning) =>
            warning.path ===
            `parentGroups.${sampleFamily.parentGroups.length}.parents.0.kind`,
        ),
      ).toBe(true)
    }
  })

  it('rejects dangling references even when a parent relationship is malformed', () => {
    const input = {
      ...sampleFamily,
      parentGroups: [
        ...sampleFamily.parentGroups,
        {
          childId: 'p2',
          parents: [{ parentId: 'missing', kind: 'unsupported' }],
        },
      ],
    }

    const result = validateFamilyInput(input)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors).toContainEqual({
        path: `parentGroups.${sampleFamily.parentGroups.length}.parents.0.parentId`,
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
