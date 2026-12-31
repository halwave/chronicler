import type { FamilyData } from './schema.ts'
import { sampleFamilyResult } from './sampleFamily.ts'

export const sampleData = sampleFamilyResult.success
  ? sampleFamilyResult.data
  : undefined

export function describeFamily(data: FamilyData): string {
  const peopleCount = Object.keys(data.people).length
  const peopleLabel = peopleCount === 1 ? 'person' : 'people'
  return `${data.meta.title}: ${peopleCount} ${peopleLabel}`
}
