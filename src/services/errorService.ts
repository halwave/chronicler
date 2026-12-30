import type { ValidationIssue } from '../family/validationTypes.ts'

export function getErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof Error && error.message.trim()) return error.message
  if (typeof error === 'string' && error.trim()) return error
  return fallbackMessage
}

export function toValidationIssue(
  error: unknown,
  path: string,
  fallbackMessage: string,
): ValidationIssue {
  return {
    path,
    message: getErrorMessage(error, fallbackMessage),
  }
}
