import sampleFamily from '../../../sample-data/sample-family.json'
import { validateFamilyInput } from '../../data/loader.ts'
import type { FamilyData } from '../../family/schema.ts'

export const sampleResult = validateFamilyInput(sampleFamily)
export const sampleData = sampleResult.success ? sampleResult.data : undefined

export function describeFamily(data: FamilyData): string {
  const peopleCount = Object.keys(data.people).length
  const peopleLabel = peopleCount === 1 ? 'person' : 'people'
  return `${data.meta.title}: ${peopleCount} ${peopleLabel}`
}
