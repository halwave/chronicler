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

export function readFamilyFile(file: File): Promise<FamilyValidationResult> {
  return new Promise((resolve) => {
    let reader: FileReader
    try {
      reader = new FileReader()
    } catch (error: unknown) {
      resolve(
        fileReadFailure(
          file,
          error,
          'The browser could not open this file for reading.',
        ),
      )
      return
    }

    reader.onerror = () => {
      resolve(
        fileReadFailure(
          file,
          reader.error,
          'The browser could not read this file.',
        ),
      )
    }
    reader.onabort = () => {
      resolve(fileReadFailure(file, undefined, 'Reading this file was cancelled.'))
    }
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        resolve(
          fileReadFailure(
            file,
            undefined,
            'The browser did not return text for this file.',
          ),
        )
        return
      }
      resolve(parseFamilyJson(reader.result))
    }

    try {
      reader.readAsText(file)
    } catch (error: unknown) {
      resolve(
        fileReadFailure(
          file,
          error,
          'The browser could not read this file.',
        ),
      )
    }
  })
}
