import sampleFamily from '../../../sample-data/sample-family.json'
import { validateFamilyInput } from './loader.ts'
import type { FamilyData } from './schema.ts'

export const sampleFamilyResult = validateFamilyInput(sampleFamily)

export function getSampleFamilyData(): FamilyData {
  if (!sampleFamilyResult.success) {
    throw new Error('Sample family data must be valid.')
  }

  return sampleFamilyResult.data
}
