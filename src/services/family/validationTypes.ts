import type { FamilyData } from './schema.ts'

export interface ValidationIssue {
  path: string
  message: string
}

export type FamilyValidationResult =
  | { success: true; data: FamilyData; warnings: ValidationIssue[] }
  | { success: false; errors: ValidationIssue[]; warnings: ValidationIssue[] }
