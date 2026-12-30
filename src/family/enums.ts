import { z } from 'zod'

export const unionStatusSchema = z.enum([
  'married',
  'widowed',
  'divorced',
  'separated',
])

export const parentRelationshipKindSchema = z.enum([
  'biological',
  'step',
  'adopted',
  'foster',
])
