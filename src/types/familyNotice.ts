import type { ValidationIssue } from '../family/validationTypes.ts'

export interface FamilyNotice {
  id: number
  kind: 'loading' | 'success' | 'warning' | 'error'
  message: string
  issues: ValidationIssue[]
}

export type PublishFamilyNotice = (
  kind: FamilyNotice['kind'],
  message: string,
  issues?: ValidationIssue[],
) => void
