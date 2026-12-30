import sampleFamily from '../../sample-data/sample-family.json'
import { validateFamilyInput } from '../data/loader.ts'

const result = validateFamilyInput(sampleFamily)
if (!result.success) throw new Error('Sample family data must be valid.')

export const sampleFamilyData = result.data
