import { useCallback } from 'react'
import type { FamilyData } from '../../family/schema.ts'
import type { FamilyNotice } from '../../types/familyNotice.ts'
import { toValidationIssue } from '../../services/errorService.ts'
import {
  createStandaloneFamilyHtml,
  downloadStandaloneFamily,
  loadDevelopmentStandaloneTemplate,
} from '../../services/standaloneFamily.ts'
import { describeFamily } from './workspaceUtils.ts'

interface UseFamilyExportOptions {
  familyData: FamilyData | undefined
  publishNotice: (
    kind: FamilyNotice['kind'],
    message: string,
    issues?: FamilyNotice['issues'],
  ) => void
}

export function useFamilyExport({
  familyData,
  publishNotice,
}: UseFamilyExportOptions): () => void {
  return useCallback(() => {
    if (!familyData) return

    void (async () => {
      try {
        const templateHtml = import.meta.env.DEV
          ? await loadDevelopmentStandaloneTemplate()
          : document.documentElement.outerHTML
        const html = await createStandaloneFamilyHtml(
          templateHtml,
          familyData,
        )
        downloadStandaloneFamily(html, familyData.meta.title)
        publishNotice(
          'success',
          `Exported ${describeFamily(familyData)} as a standalone HTML file.`,
        )
      } catch (error: unknown) {
        publishNotice('error', 'Could not export the standalone family file.', [
          toValidationIssue(
            error,
            'export',
            'The standalone family file could not be created.',
          ),
        ])
      }
    })()
  }, [familyData, publishNotice])
}
