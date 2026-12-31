import type {
  FamilyData,
  FamilyUnion,
  ParentGroup,
  Person,
} from './schema.ts'
import type { ValidationIssue } from './validationTypes.ts'

function hasParentCycle(
  links: { parentId: string; childId: string }[],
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
    const personId = ready.pop()!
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
    if (
      person.birthDate &&
      person.deathDate &&
      person.birthDate > person.deathDate
    ) {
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

function validateParentGroups(
  groups: ParentGroup[],
  people: Record<string, Person>,
): ValidationIssue[] {
  const errors: ValidationIssue[] = []
  const parentPairs = new Set<string>()
  const usableLinks: { parentId: string; childId: string }[] = []

  for (const [groupIndex, group] of groups.entries()) {
    for (const [parentIndex, parent] of group.parents.entries()) {
      const pairKey = JSON.stringify([parent.parentId, group.childId])
      if (parentPairs.has(pairKey)) {
        errors.push({
          path: `parentGroups.${groupIndex}.parents.${parentIndex}`,
          message: 'Duplicate parent-child link.',
        })
      }
      parentPairs.add(pairKey)

      if (
        Object.hasOwn(people, parent.parentId) &&
        Object.hasOwn(people, group.childId)
      ) {
        usableLinks.push({ parentId: parent.parentId, childId: group.childId })
      }
    }
  }

  if (hasParentCycle(usableLinks, people)) {
    errors.push({ path: 'parentGroups', message: 'Parent-child cycles are not allowed.' })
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
    ...validateParentGroups(data.parentGroups, data.people),
    ...validateUnionDates(data.unions),
  ]
}
