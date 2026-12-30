import { z } from 'zod'

export const unionStatusSchema = z.enum([
  'married',
  'widowed',
  'divorced',
  'separated',
])

export const parentLinkKindSchema = z.enum([
  'biological',
  'step',
  'adopted',
  'foster',
])
