import { validateFamilySchema } from './schemaValidator.ts'
import { validateFamilyData } from './validator.ts'
import type { FamilyValidationResult } from './validationTypes.ts'
import { getErrorMessage } from '../errorService.ts'

export type { FamilyValidationResult } from './validationTypes.ts'

export function validateFamilyInput(input: unknown): FamilyValidationResult {
  const schemaResult = validateFamilySchema(input)
  if (!schemaResult.success) return schemaResult

  const errors = validateFamilyData(schemaResult.data)
  if (errors.length > 0) {
    return { success: false, errors, warnings: schemaResult.warnings }
  }
  return {
    success: true,
    data: schemaResult.data,
    warnings: schemaResult.warnings,
  }
}

export function parseFamilyJson(jsonText: string): FamilyValidationResult {
  let input: unknown

  try {
    input = JSON.parse(jsonText)
  } catch (error) {
    return {
      success: false,
      errors: [
        {
          path: 'json',
          message: `Invalid JSON: ${getErrorMessage(error, 'The JSON could not be parsed.')}`,
        },
      ],
      warnings: [],
    }
  }

  return validateFamilyInput(input)
}
