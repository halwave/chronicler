import { z } from 'zod'

export const FAMILY_SCHEMA_VERSION = '1.3'

const idSchema = z.string().min(1)
const dateSchema = z.iso.date()

export const personSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  birthDate: dateSchema,
  deathDate: dateSchema.nullable().optional(),
  avatar: z.string().optional(),
  bio: z.string().optional(),
})

export const unionSchema = z.object({
  id: idSchema,
  partners: z.tuple([idSchema, idSchema]),
  status: z.enum(['married', 'widowed', 'divorced', 'separated']),
  startDate: dateSchema,
  endDate: dateSchema.nullable(),
}).refine((union) => union.partners[0] !== union.partners[1], {
  path: ['partners'],
  message: 'A union must have two distinct partners.',
})

export const parentLinkSchema = z.object({
  parentId: idSchema,
  childId: idSchema,
  unionId: idSchema.optional(),
  kind: z.enum(['biological', 'step', 'adopted']),
})

const metaSchema = z.object({
  title: z.string().min(1),
  schemaVersion: z.string().min(1),
})

export const familySchema = z.object({
  meta: metaSchema,
  people: z.record(z.string(), personSchema),
  unions: z.record(z.string(), unionSchema),
  parentLinks: z.array(parentLinkSchema),
})

export type Person = z.infer<typeof personSchema>
export type FamilyUnion = z.infer<typeof unionSchema>
export type ParentLink = z.infer<typeof parentLinkSchema>
export type FamilyData = z.infer<typeof familySchema>

export interface ValidationIssue {
  path: string
  message: string
}

export type FamilyValidationResult =
  | { success: true; data: FamilyData; warnings: ValidationIssue[] }
  | { success: false; errors: ValidationIssue[]; warnings: ValidationIssue[] }

const familyEnvelopeSchema = z.object({
  meta: metaSchema,
  people: z.record(z.string(), z.unknown()),
  unions: z.record(z.string(), z.unknown()),
  parentLinks: z.array(z.unknown()),
})

function issuesAtPath(
  issues: readonly z.ZodIssue[],
  prefix = '',
): ValidationIssue[] {
  return issues.map((issue) => ({
    path: [prefix, ...issue.path.map(String)].filter(Boolean).join('.') || 'family',
    message: issue.message,
  }))
}

function addIssue(
  issues: ValidationIssue[],
  path: string,
  message: string,
): void {
  issues.push({ path, message })
}

function findParentCycle(links: ParentLink[], people: Record<string, Person>): boolean {
  const childrenByParent = new Map<string, string[]>()

  for (const link of links) {
    if (!people[link.parentId] || !people[link.childId]) continue
    const children = childrenByParent.get(link.parentId) ?? []
    children.push(link.childId)
    childrenByParent.set(link.parentId, children)
  }

  const state = new Map<string, 'visiting' | 'visited'>()

  function visit(personId: string): boolean {
    state.set(personId, 'visiting')

    for (const childId of childrenByParent.get(personId) ?? []) {
      if (state.get(childId) === 'visiting') return true
      if (!state.has(childId) && visit(childId)) return true
    }

    state.set(personId, 'visited')
    return false
  }

  return Object.keys(people).some((personId) =>
    !state.has(personId) && visit(personId),
  )
}

function validateUnionDateRanges(
  unions: Record<string, FamilyUnion>,
  errors: ValidationIssue[],
): void {
  const intervalsByPerson = new Map<
    string,
    { unionId: string; startDate: string; endDate: string | null }[]
  >()

  for (const [unionId, union] of Object.entries(unions)) {
    if (union.endDate && union.startDate > union.endDate) {
      addIssue(
        errors,
        `unions.${unionId}.endDate`,
        'A union end date cannot be before its start date.',
      )
    }

    for (const partnerId of union.partners) {
      const intervals = intervalsByPerson.get(partnerId) ?? []
      intervals.push({ unionId, startDate: union.startDate, endDate: union.endDate })
      intervalsByPerson.set(partnerId, intervals)
    }
  }

  for (const [personId, intervals] of intervalsByPerson) {
    intervals.sort((left, right) => left.startDate.localeCompare(right.startDate))

    let furthestEnd = intervals[0].endDate ?? '9999-12-31'
    let furthestUnionId = intervals[0].unionId

    for (const interval of intervals.slice(1)) {
      if (interval.startDate <= furthestEnd) {
        addIssue(
          errors,
          `unions.${interval.unionId}.partners`,
          `Union date range overlaps ${furthestUnionId} for person ${personId}.`,
        )
      }

      const intervalEnd = interval.endDate ?? '9999-12-31'
      if (intervalEnd > furthestEnd) {
        furthestEnd = intervalEnd
        furthestUnionId = interval.unionId
      }
    }
  }
}

export function validateFamilyData(input: unknown): FamilyValidationResult {
  const envelopeResult = familyEnvelopeSchema.safeParse(input)
  if (!envelopeResult.success) {
    return {
      success: false,
      errors: issuesAtPath(envelopeResult.error.issues),
      warnings: [],
    }
  }

  const { meta, people: rawPeople, unions: rawUnions, parentLinks: rawLinks } =
    envelopeResult.data
  const errors: ValidationIssue[] = []
  const warnings: ValidationIssue[] = []

  if (meta.schemaVersion !== FAMILY_SCHEMA_VERSION) {
    addIssue(
      errors,
      'meta.schemaVersion',
      `Unsupported schema version "${meta.schemaVersion}". Expected "${FAMILY_SCHEMA_VERSION}".`,
    )
  }

  const people: Record<string, Person> = {}
  for (const [key, value] of Object.entries(rawPeople)) {
    const personResult = personSchema.safeParse(value)
    if (!personResult.success) {
      warnings.push(...issuesAtPath(personResult.error.issues, `people.${key}`))
      continue
    }

    if (personResult.data.id !== key) {
      addIssue(
        warnings,
        `people.${key}.id`,
        'Person id must match its people object key; this record was omitted.',
      )
      continue
    }

    if (
      personResult.data.deathDate &&
      personResult.data.birthDate > personResult.data.deathDate
    ) {
      addIssue(
        errors,
        `people.${key}.deathDate`,
        'A death date cannot be before the birth date.',
      )
    }

    people[key] = personResult.data
  }

  if (Object.keys(people).length === 0) {
    addIssue(errors, 'people', 'The family data must contain at least one usable person.')
  }

  const unions: Record<string, FamilyUnion> = {}
  for (const [key, value] of Object.entries(rawUnions)) {
    const unionResult = unionSchema.safeParse(value)
    if (!unionResult.success) {
      errors.push(...issuesAtPath(unionResult.error.issues, `unions.${key}`))
      continue
    }

    if (unionResult.data.id !== key) {
      addIssue(errors, `unions.${key}.id`, 'Union id must match its unions object key.')
      continue
    }

    unions[key] = unionResult.data
  }

  for (const [unionId, union] of Object.entries(unions)) {
    for (const partnerId of union.partners) {
      if (!people[partnerId]) {
        addIssue(
          errors,
          `unions.${unionId}.partners`,
          `Partner "${partnerId}" does not reference a usable person.`,
        )
      }
    }
  }

  const parentLinks: ParentLink[] = []
  const parentPairs = new Set<string>()

  for (const [index, value] of rawLinks.entries()) {
    const linkResult = parentLinkSchema.safeParse(value)
    if (!linkResult.success) {
      warnings.push(...issuesAtPath(linkResult.error.issues, `parentLinks.${index}`))
      continue
    }

    const link = linkResult.data
    const pairKey = JSON.stringify([link.parentId, link.childId])
    if (parentPairs.has(pairKey)) {
      addIssue(
        errors,
        `parentLinks.${index}`,
        'Duplicate parent-child links are not allowed.',
      )
    } else {
      parentPairs.add(pairKey)
    }

    if (!people[link.parentId]) {
      addIssue(
        errors,
        `parentLinks.${index}.parentId`,
        `Parent "${link.parentId}" does not reference a usable person.`,
      )
    }
    if (!people[link.childId]) {
      addIssue(
        errors,
        `parentLinks.${index}.childId`,
        `Child "${link.childId}" does not reference a usable person.`,
      )
    }

    if (link.unionId) {
      const union = unions[link.unionId]
      if (!union) {
        addIssue(
          errors,
          `parentLinks.${index}.unionId`,
          `Union "${link.unionId}" does not exist.`,
        )
      } else if (!union.partners.includes(link.parentId)) {
        addIssue(
          errors,
          `parentLinks.${index}.unionId`,
          `Union "${link.unionId}" does not include parent "${link.parentId}".`,
        )
      }
    }

    parentLinks.push(link)
  }

  if (findParentCycle(parentLinks, people)) {
    addIssue(errors, 'parentLinks', 'Parent-child cycles are not allowed.')
  }

  validateUnionDateRanges(unions, errors)

  if (errors.length > 0) {
    return { success: false, errors, warnings }
  }

  return {
    success: true,
    data: { meta, people, unions, parentLinks },
    warnings,
  }
}
