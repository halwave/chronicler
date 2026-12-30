import { parseFamilyJson, type FamilyValidationResult } from '../data/loader.ts'
import { toValidationIssue } from './errorService.ts'

function fileReadFailure(
  file: File,
  error: unknown,
  fallbackMessage: string,
): FamilyValidationResult {
  return {
    success: false,
    errors: [toValidationIssue(error, file.name, fallbackMessage)],
    warnings: [],
  }
}

export async function readFamilyFile(
  file: File,
): Promise<FamilyValidationResult> {
  try {
    return parseFamilyJson(await file.text())
  } catch (error: unknown) {
    return fileReadFailure(
      file,
      error,
      'The browser could not read this file.',
    )
  }
}
