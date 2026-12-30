import type { FamilyUnion, Person } from './schema.ts'
import type { ValidationIssue } from './validationTypes.ts'

function readIdReference(value: unknown, field: string): string | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return undefined
  }

  const reference = Object.getOwnPropertyDescriptor(value, field)?.value
  return typeof reference === 'string' && reference.length > 0
    ? reference
    : undefined
}

function readArrayReference(value: unknown, field: string): unknown[] | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return undefined
  }

  const reference = Object.getOwnPropertyDescriptor(value, field)?.value
  return Array.isArray(reference) ? reference : undefined
}

export function validateParentGroupReferences(
  value: unknown,
  index: number,
  people: Record<string, Person>,
  unions: Record<string, FamilyUnion>,
): ValidationIssue[] {
  const errors: ValidationIssue[] = []
  const childId = readIdReference(value, 'childId')
  const unionId = readIdReference(value, 'unionId')
  const rawParents = readArrayReference(value, 'parents')
  const parentIds: string[] = []

  if (childId && !Object.hasOwn(people, childId)) {
    errors.push({
      path: `parentGroups.${index}.childId`,
      message: `Unknown child id "${childId}".`,
    })
  }

  for (const [parentIndex, parent] of (rawParents ?? []).entries()) {
    const parentId = readIdReference(parent, 'parentId')
    if (!parentId) continue

    parentIds.push(parentId)
    if (!Object.hasOwn(people, parentId)) {
      errors.push({
        path: `parentGroups.${index}.parents.${parentIndex}.parentId`,
        message: `Unknown parent id "${parentId}".`,
      })
    }
  }

  const union = unionId && Object.hasOwn(unions, unionId)
    ? unions[unionId]
    : undefined
  if (unionId && !union) {
    errors.push({
      path: `parentGroups.${index}.unionId`,
      message: `Unknown union id "${unionId}".`,
    })
  } else if (
    unionId &&
    union &&
    rawParents &&
    parentIds.length === rawParents.length &&
    parentIds.every((parentId) => Object.hasOwn(people, parentId))
  ) {
    const uniqueParentIds = new Set(parentIds)
    if (
      parentIds.length !== union.partners.length ||
      uniqueParentIds.size !== union.partners.length ||
      !union.partners.every((partnerId) => uniqueParentIds.has(partnerId))
    ) {
      errors.push({
        path: `parentGroups.${index}.parents`,
        message: `A parent group linked to union "${unionId}" must list both partners exactly once.`,
      })
    }
  }

  return errors
}
