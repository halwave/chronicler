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

export function validateParentLinkReferences(
  value: unknown,
  index: number,
  people: Record<string, Person>,
  unions: Record<string, FamilyUnion>,
): ValidationIssue[] {
  const errors: ValidationIssue[] = []
  const parentId = readIdReference(value, 'parentId')
  const childId = readIdReference(value, 'childId')
  const unionId = readIdReference(value, 'unionId')

  if (parentId && !Object.hasOwn(people, parentId)) {
    errors.push({
      path: `parentLinks.${index}.parentId`,
      message: `Unknown parent id "${parentId}".`,
    })
  }
  if (childId && !Object.hasOwn(people, childId)) {
    errors.push({
      path: `parentLinks.${index}.childId`,
      message: `Unknown child id "${childId}".`,
    })
  }

  const union = unionId && Object.hasOwn(unions, unionId)
    ? unions[unionId]
    : undefined
  if (unionId && !union) {
    errors.push({
      path: `parentLinks.${index}.unionId`,
      message: `Unknown union id "${unionId}".`,
    })
  } else if (
    parentId &&
    Object.hasOwn(people, parentId) &&
    union &&
    !union.partners.includes(parentId)
  ) {
    errors.push({
      path: `parentLinks.${index}.unionId`,
      message: `Union "${unionId}" does not include parent "${parentId}".`,
    })
  }

  return errors
}
