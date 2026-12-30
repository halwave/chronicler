import type { FamilyData, FamilyUnion, ParentLink, Person } from './schema.ts'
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

  const union = unionId ? unions[unionId] : undefined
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

function hasParentCycle(
  links: ParentLink[],
  people: Record<string, Person>,
): boolean {
  const childrenByParent = new Map<string, string[]>()
  const parentCounts: Record<string, number> = Object.fromEntries(
    Object.keys(people).map((personId): [string, number] => [personId, 0]),
  )

  for (const { parentId, childId } of links) {
    const children = childrenByParent.get(parentId) ?? []
    children.push(childId)
    childrenByParent.set(parentId, children)
    parentCounts[childId] += 1
  }

  const ready = Object.entries(parentCounts)
    .filter(([, parentCount]) => parentCount === 0)
    .map(([personId]) => personId)
  let processed = 0

  while (ready.length > 0) {
    const personId = ready.pop()
    if (personId === undefined) continue
    processed += 1

    for (const childId of childrenByParent.get(personId) ?? []) {
      const parentCount = parentCounts[childId] - 1
      parentCounts[childId] = parentCount
      if (parentCount === 0) ready.push(childId)
    }
  }

  return processed !== Object.keys(parentCounts).length
}

function validatePeople(people: Record<string, Person>): ValidationIssue[] {
  const errors: ValidationIssue[] = []

  if (Object.keys(people).length === 0) {
    errors.push({ path: 'people', message: 'At least one usable person is required.' })
  }

  for (const [personId, person] of Object.entries(people)) {
    if (person.deathDate && person.birthDate > person.deathDate) {
      errors.push({
        path: `people.${personId}.deathDate`,
        message: 'Death date cannot be before birth date.',
      })
    }
  }

  return errors
}

function validateUnions(
  unions: Record<string, FamilyUnion>,
  people: Record<string, Person>,
): ValidationIssue[] {
  const errors: ValidationIssue[] = []

  for (const [unionId, union] of Object.entries(unions)) {
    if (union.partners[0] === union.partners[1]) {
      errors.push({
        path: `unions.${unionId}.partners`,
        message: 'A union must have two distinct partners.',
      })
    }

    for (const partnerId of union.partners) {
      if (!Object.hasOwn(people, partnerId)) {
        errors.push({
          path: `unions.${unionId}.partners`,
          message: `Unknown partner id "${partnerId}".`,
        })
      }
    }
  }

  return errors
}

function validateParentLinks(
  links: ParentLink[],
  people: Record<string, Person>,
  unions: Record<string, FamilyUnion>,
): ValidationIssue[] {
  const errors: ValidationIssue[] = []
  const parentPairs = new Set<string>()
  const usableLinks: ParentLink[] = []

  for (const [index, link] of links.entries()) {
    const pairKey = JSON.stringify([link.parentId, link.childId])
    if (parentPairs.has(pairKey)) {
      errors.push({
        path: `parentLinks.${index}`,
        message: 'Duplicate parent-child link.',
      })
    }
    parentPairs.add(pairKey)

    errors.push(...validateParentLinkReferences(link, index, people, unions))
    if (
      Object.hasOwn(people, link.parentId) &&
      Object.hasOwn(people, link.childId)
    ) {
      usableLinks.push(link)
    }
  }

  if (hasParentCycle(usableLinks, people)) {
    errors.push({ path: 'parentLinks', message: 'Parent-child cycles are not allowed.' })
  }
  return errors
}

function validateUnionDates(
  unions: Record<string, FamilyUnion>,
): ValidationIssue[] {
  const errors: ValidationIssue[] = []
  const intervalsByPerson = new Map<
    string,
    { unionId: string; startDate: string; endDate: string | null }[]
  >()

  for (const [unionId, union] of Object.entries(unions)) {
    if (union.endDate !== null && union.startDate > union.endDate) {
      errors.push({
        path: `unions.${unionId}.endDate`,
        message: 'End date cannot be before start date.',
      })
    }

    for (const partnerId of union.partners) {
      const intervals = intervalsByPerson.get(partnerId) ?? []
      intervals.push({ unionId, startDate: union.startDate, endDate: union.endDate })
      intervalsByPerson.set(partnerId, intervals)
    }
  }

  for (const [personId, intervals] of intervalsByPerson) {
    intervals.sort((left, right) => left.startDate.localeCompare(right.startDate))

    let furthestEnd = intervals[0].endDate
    let furthestUnionId = intervals[0].unionId
    for (const interval of intervals.slice(1)) {
      if (furthestEnd === null || interval.startDate <= furthestEnd) {
        errors.push({
          path: `unions.${interval.unionId}.partners`,
          message: `Union date range overlaps ${furthestUnionId} for person ${personId}.`,
        })
      }

      if (
        furthestEnd !== null &&
        (interval.endDate === null || interval.endDate > furthestEnd)
      ) {
        furthestEnd = interval.endDate
        furthestUnionId = interval.unionId
      }
    }
  }

  return errors
}

export function validateFamilyData(data: FamilyData): ValidationIssue[] {
  return [
    ...validatePeople(data.people),
    ...validateUnions(data.unions, data.people),
    ...validateParentLinks(data.parentLinks, data.people, data.unions),
    ...validateUnionDates(data.unions),
  ]
}
