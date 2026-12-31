import { useEffect, useRef } from 'react'
import {
  parseEmbeddedFamily,
  STANDALONE_FAMILY_ELEMENT_ID,
} from '../../services/standaloneFamily.ts'
import { toValidationIssue } from '../../services/errorService.ts'
import type { FamilyNotice } from '../../types/familyNotice.ts'
import type { FamilyWorkspaceAction } from './workspaceState.ts'
import { describeFamily, sampleData, sampleErrors, sampleResult } from './workspaceUtils.ts'
import { validateFamilyInput } from '../../data/loader.ts'

interface UseFamilyRestorationOptions {
  dispatch: (action: FamilyWorkspaceAction) => void
  publishNotice: (
    kind: FamilyNotice['kind'],
    message: string,
    issues?: FamilyNotice['issues'],
  ) => void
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
      if (sampleResult.success) {
        publishNotice(
          sampleResult.warnings.length > 0 ? 'warning' : 'success',
          `${describeFamily(sampleResult.data)} loaded.`,
          sampleResult.warnings,
        )
      } else {
        publishNotice(
          'error',
          'Sample data validation failed.',
          sampleResult.errors,
        )
      }
    }

    function showSampleFallback(
      message: string,
      issues: FamilyNotice['issues'],
    ): void {
      if (sampleData) dispatch({ type: 'family-loaded', data: sampleData })
      if (sampleData) {
        publishNotice('warning', `${message} Showing the sample family.`, issues)
      } else {
        publishNotice(
          'error',
          `${message} Sample data could not be loaded.`,
          [...issues, ...sampleErrors],
        )
      }
    }

    function restoreFamily(): void {
      let fromEmbeddedExport = false
      try {
        const embeddedText = document
          .getElementById(STANDALONE_FAMILY_ELEMENT_ID)
          ?.textContent?.trim()
        fromEmbeddedExport = Boolean(embeddedText)
        dispatch({
          type: 'standalone-mode-changed',
          isStandaloneViewer: fromEmbeddedExport,
        })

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

        if (sampleData) dispatch({ type: 'family-loaded', data: sampleData })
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
