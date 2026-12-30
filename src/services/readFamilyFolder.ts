import type { FamilyValidationResult } from '../data/loader.ts'
import type { FamilyData } from '../family/schema.ts'
import type { ValidationIssue } from '../family/validationTypes.ts'
import { createAvatarAssets, type AvatarAssets } from './createAvatarAssets.ts'
import { toValidationIssue } from './errorService.ts'
import { readFamilyFile } from './readFamilyFile.ts'

export type FamilyFolderResult =
  | {
      success: true
      data: FamilyData
      warnings: ValidationIssue[]
      assets: AvatarAssets
      familyFileName: string
    }
  | {
      success: false
      errors: ValidationIssue[]
      warnings: ValidationIssue[]
    }

function folderFailure(message: string): FamilyFolderResult {
  return {
    success: false,
    errors: [{ path: 'familyFolder', message }],
    warnings: [],
  }
}

function folderOperationFailure(
  error: unknown,
  fallbackMessage: string,
  warnings: ValidationIssue[] = [],
  messagePrefix?: string,
): FamilyFolderResult {
  const issue = toValidationIssue(error, 'familyFolder', fallbackMessage)
  return {
    success: false,
    errors: [
      messagePrefix
        ? { ...issue, message: `${messagePrefix}: ${issue.message}` }
        : issue,
    ],
    warnings,
  }
}

export async function readFamilyFolder(files: File[]): Promise<FamilyFolderResult> {
  try {
    const familyFiles = files.filter((file) => file.name.toLowerCase().endsWith('.json'))

    if (familyFiles.length === 0) {
      return folderFailure('Select a folder containing one family JSON file.')
    }
    if (familyFiles.length > 1) {
      return folderFailure(
        'The selected folder contains multiple JSON files. Keep one family JSON file in the folder and try again.',
      )
    }

    const familyFile = familyFiles[0]
    const result: FamilyValidationResult = await readFamilyFile(familyFile)
    if (!result.success) return result

    try {
      const assets = createAvatarAssets(files, familyFile, result.data)
      return {
        success: true,
        data: result.data,
        warnings: result.warnings,
        assets,
        familyFileName: familyFile.name,
      }
    } catch (error: unknown) {
      return folderOperationFailure(
        error,
        'Asset creation failed.',
        result.warnings,
        'Could not load image assets',
      )
    }
  } catch (error: unknown) {
    return folderOperationFailure(
      error,
      'The selected family folder could not be read.',
    )
  }
}
