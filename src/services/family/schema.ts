import { z } from 'zod'
import { parentRelationshipKindSchema, unionStatusSchema } from './enums.ts'

const idSchema = z.string().min(1)
const dateSchema = z.iso.date()

function isIdRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export const familyMetaSchema = z.object({
  title: z.string().min(1),
})

export const personSchema = z.object({
  name: z.string().min(1),
  birthDate: dateSchema.optional(),
  birthLocation: z.string().trim().min(1).optional(),
  deathDate: z.preprocess(
    (value) => (value === null ? undefined : value),
    dateSchema.optional(),
  ),
  bio: z.string().optional(),
  primaryOccupation: z.string().trim().min(1).optional(),
  secondaryOccupations: z.array(z.string().trim().min(1)).optional(),
})

export const personRecordSchema = personSchema.extend({
  id: idSchema.optional(),
})

export const unionSchema = z.object({
  partners: z.tuple([idSchema, idSchema]),
  status: unionStatusSchema,
  startDate: dateSchema,
  endDate: dateSchema.nullable(),
})

export const unionRecordSchema = unionSchema.extend({
  id: idSchema.optional(),
})

export const parentRelationshipSchema = z.object({
  parentId: idSchema,
  kind: parentRelationshipKindSchema,
})

export const parentGroupSchema = z.object({
  childId: idSchema,
  unionId: idSchema.optional(),
  parents: z.array(parentRelationshipSchema).min(1),
})

const idRecordSchema = z.custom<Record<string, unknown>>(isIdRecord, {
  message: 'Expected an object keyed by IDs.',
})

export const familyEnvelopeSchema = z.object({
  meta: familyMetaSchema,
  people: idRecordSchema,
  unions: idRecordSchema,
  parentGroups: z.array(z.unknown()),
}).strict()

export type Person = z.infer<typeof personSchema>
export type FamilyUnion = z.infer<typeof unionSchema>
export type ParentRelationship = z.infer<typeof parentRelationshipSchema>
export type ParentGroup = z.infer<typeof parentGroupSchema>
export type FamilyMeta = z.infer<typeof familyMetaSchema>

export interface FamilyData {
  meta: FamilyMeta
  people: Record<string, Person>
  unions: Record<string, FamilyUnion>
  parentGroups: ParentGroup[]
}
