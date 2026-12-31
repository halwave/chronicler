import sampleFamily from '../../../sample-data/sample-family.json'
import { validateFamilyInput, type FamilyValidationResult } from '../../data/loader.ts'
import type { FamilyData } from '../../family/schema.ts'

export const sampleResult: FamilyValidationResult = validateFamilyInput(sampleFamily)
export const sampleData = sampleResult.success ? sampleResult.data : undefined
export const sampleErrors = sampleResult.success ? [] : sampleResult.errors

export function describeFamily(data: FamilyData): string {
  const peopleCount = Object.keys(data.people).length
  const peopleLabel = peopleCount === 1 ? 'person' : 'people'
  return `${data.meta.title}: ${peopleCount} ${peopleLabel}`
}
