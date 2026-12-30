import type { ValidationIssue } from '../family/validationTypes.ts'

export interface FamilyNotice {
  id: number
  kind: 'loading' | 'success' | 'warning' | 'error'
  message: string
  issues: ValidationIssue[]
}
