import {
  familyEnvelopeSchema,
  parentGroupSchema,
  personRecordSchema,
  unionRecordSchema,
  type ParentGroup,
  type FamilyUnion,
  type Person,
} from './schema.ts'
import { validateParentGroupReferences } from './referenceValidator.ts'
import type { FamilyValidationResult, ValidationIssue } from './validationTypes.ts'

function issuesAtPath(
  issues: readonly { path: PropertyKey[]; message: string }[],
  prefix = '',
): ValidationIssue[] {
  return issues.map((issue) => ({
    path: [prefix, ...issue.path.map(String)].filter(Boolean).join('.') || 'family',
    message: issue.message,
  }))
}

export function validateFamilySchema(input: unknown): FamilyValidationResult {
  const fileResult = familyEnvelopeSchema.safeParse(input)
  if (!fileResult.success) {
    return {
      success: false,
      errors: issuesAtPath(fileResult.error.issues),
      warnings: [],
    }
  }

  const {
    meta,
    people: rawPeople,
    unions: rawUnions,
    parentGroups: rawGroups,
  } = fileResult.data
  const errors: ValidationIssue[] = []
  const warnings: ValidationIssue[] = []

  const peopleEntries: [string, Person][] = []
  for (const [key, value] of Object.entries(rawPeople)) {
    const result = personRecordSchema.safeParse(value)
    if (!result.success) {
      warnings.push(...issuesAtPath(result.error.issues, `people.${key}`))
      continue
    }

    const { id: legacyId, ...person } = result.data
    if (legacyId !== undefined && legacyId !== key) {
      warnings.push({
        path: `people.${key}.id`,
        message: 'Person id must match its object key; record omitted.',
      })
      continue
    }
    peopleEntries.push([key, person])
  }
  const people: Record<string, Person> = Object.fromEntries(peopleEntries)

  const unionEntries: [string, FamilyUnion][] = []
  for (const [key, value] of Object.entries(rawUnions)) {
    const result = unionRecordSchema.safeParse(value)
    if (!result.success) {
      errors.push(...issuesAtPath(result.error.issues, `unions.${key}`))
      continue
    }

    const { id: legacyId, ...union } = result.data
    if (legacyId !== undefined && legacyId !== key) {
      errors.push({
        path: `unions.${key}.id`,
        message: 'Union id must match its object key.',
      })
      continue
    }
    unionEntries.push([key, union])
  }
  const unions: Record<string, FamilyUnion> = Object.fromEntries(unionEntries)

  const parentGroups: ParentGroup[] = []
  for (const [index, value] of rawGroups.entries()) {
    const result = parentGroupSchema.safeParse(value)
    if (!result.success) {
      warnings.push(...issuesAtPath(result.error.issues, `parentGroups.${index}`))
      errors.push(...validateParentGroupReferences(value, index, people, unions))
      continue
    }

    errors.push(...validateParentGroupReferences(value, index, people, unions))
    parentGroups.push(result.data)
  }

  if (errors.length > 0) return { success: false, errors, warnings }
  return { success: true, data: { meta, people, unions, parentGroups }, warnings }
}
