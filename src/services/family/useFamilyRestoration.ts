import { useEffect, useRef } from 'react'
import {
  getEmbeddedFamilyText,
  parseEmbeddedFamily,
} from './standaloneFamily.ts'
import { toValidationIssue } from '../errorService.ts'
import type { FamilyNotice, PublishFamilyNotice } from './familyNotice.ts'
import type { FamilyWorkspaceAction } from './workspaceState.ts'
import { describeFamily } from './workspaceUtils.ts'
import { sampleFamilyResult } from './sampleFamily.ts'
import { validateFamilyInput } from './loader.ts'

interface UseFamilyRestorationOptions {
  dispatch: (action: FamilyWorkspaceAction) => void
  publishNotice: PublishFamilyNotice
}

export function useFamilyRestoration({
  dispatch,
  publishNotice,
}: UseFamilyRestorationOptions): void {
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true

    function showDefaultFamily(): void {
      if (!sampleFamilyResult.success) {
        publishNotice(
          'error',
          'Sample data validation failed.',
          sampleFamilyResult.errors,
        )
        return
      }

      dispatch({ type: 'family-loaded', data: sampleFamilyResult.data })
      publishNotice(
        sampleFamilyResult.warnings.length > 0 ? 'warning' : 'success',
        `${describeFamily(sampleFamilyResult.data)} loaded.`,
        sampleFamilyResult.warnings,
      )
    }

    function showSampleFallback(
      message: string,
      issues: FamilyNotice['issues'],
    ): void {
      if (!sampleFamilyResult.success) {
        publishNotice(
          'error',
          `${message} Sample data could not be loaded.`,
          [...issues, ...sampleFamilyResult.errors],
        )
        return
      }

      dispatch({ type: 'family-loaded', data: sampleFamilyResult.data })
      publishNotice('warning', `${message} Showing the sample family.`, issues)
    }

    function restoreFamily(): void {
      let fromEmbeddedExport = false
      try {
        const embeddedText = getEmbeddedFamilyText()
        fromEmbeddedExport = Boolean(embeddedText)

        if (embeddedText) {
          const embedded = parseEmbeddedFamily(embeddedText)
          const result = validateFamilyInput(embedded.data)
          if (!result.success) {
            showSampleFallback(
              'Embedded family data could not be validated.',
              [...result.errors, ...result.warnings],
            )
            return
          }

          dispatch({ type: 'family-loaded', data: result.data })
          if (result.warnings.length > 0) {
            publishNotice(
              'warning',
              `Some embedded data in ${describeFamily(result.data)} was omitted.`,
              result.warnings,
            )
          }
          return
        }

        showDefaultFamily()
      } catch (error: unknown) {
        showSampleFallback(
          fromEmbeddedExport
            ? 'Could not load embedded family data.'
            : 'Could not load the sample family.',
          [
            toValidationIssue(
              error,
              fromEmbeddedExport ? 'embeddedFamily' : 'sampleFamily',
              fromEmbeddedExport
                ? 'The standalone family data could not be read.'
                : 'The sample family could not be loaded.',
            ),
          ],
        )
      }
    }

    restoreFamily()
  }, [dispatch, publishNotice])
}
