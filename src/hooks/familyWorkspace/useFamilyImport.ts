import { useCallback } from 'react'
import type { FamilyNotice } from '../../types/familyNotice.ts'
import { readFamilyFile } from '../../services/readFamilyFile.ts'
import type { FamilyWorkspaceAction } from './workspaceState.ts'
import { describeFamily, sampleData } from './workspaceUtils.ts'

interface UseFamilyImportOptions {
  dispatch: (action: FamilyWorkspaceAction) => void
  hasFamilyData: boolean
  importRequestIdRef: { current: number }
  publishNotice: (
    kind: FamilyNotice['kind'],
    message: string,
    issues?: FamilyNotice['issues'],
  ) => void
}

export function useFamilyImport({
  dispatch,
  hasFamilyData,
  importRequestIdRef,
  publishNotice,
}: UseFamilyImportOptions): (file: File | null) => void {
  return useCallback(
    (file: File | null): void => {
      if (!file) return

      const requestId = importRequestIdRef.current + 1
      importRequestIdRef.current = requestId
      if (!hasFamilyData && sampleData) {
        dispatch({ type: 'family-loaded', data: sampleData })
      }
      publishNotice('loading', `Reading ${file.name}...`)

      void (async () => {
        const result = await readFamilyFile(file)
        if (requestId !== importRequestIdRef.current) return

        if (!result.success) {
          publishNotice(
            'error',
            'Could not load the selected JSON; the current graph was kept.',
            [...result.errors, ...result.warnings],
          )
          return
        }

        dispatch({
          type: 'family-loaded',
          data: result.data,
        })

        if (requestId !== importRequestIdRef.current) return
        publishNotice(
          result.warnings.length > 0 ? 'warning' : 'success',
          `Loaded ${describeFamily(result.data)} from ${file.name}.`,
          result.warnings,
        )
      })()
    },
    [dispatch, hasFamilyData, importRequestIdRef, publishNotice],
  )
}
