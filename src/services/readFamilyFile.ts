import { parseFamilyJson, type FamilyValidationResult } from '../data/loader.ts'
import { getErrorMessage } from '../functions/getErrorMessage.ts'

function fileReadFailure(file: File, message: string): FamilyValidationResult {
  return {
    success: false,
    errors: [{ path: file.name, message }],
    warnings: [],
  }
}

export function readFamilyFile(file: File): Promise<FamilyValidationResult> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onerror = () => {
      resolve(
        fileReadFailure(
          file,
          reader.error?.message ?? 'The browser could not read this file.',
        ),
      )
    }
    reader.onabort = () => {
      resolve(fileReadFailure(file, 'Reading this file was cancelled.'))
    }
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        resolve(fileReadFailure(file, 'The browser did not return text for this file.'))
        return
      }
      resolve(parseFamilyJson(reader.result))
    }

    try {
      reader.readAsText(file)
    } catch (error: unknown) {
      resolve(fileReadFailure(file, getErrorMessage(error)))
    }
  })
}
