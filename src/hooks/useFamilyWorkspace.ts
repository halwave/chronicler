import { useEffect, useRef, useState } from 'react'
import sampleFamily from '../../sample-data/sample-family.json'
import { validateFamilyInput, type FamilyValidationResult } from '../data/loader.ts'
import type { FamilyData, Person } from '../family/schema.ts'
import type { ValidationIssue } from '../family/validationTypes.ts'
import { getPersonRelatives, type PersonRelatives } from '../functions/getPersonRelatives.ts'
import {
  createAvatarAssetsFromBlobs,
  revokeAvatarUrls,
} from '../services/createAvatarAssets.ts'
import { toValidationIssue } from '../services/errorService.ts'
import { loadLastFamily, saveLastFamily } from '../services/familyPersistence.ts'
import { readFamilyFolder } from '../services/readFamilyFolder.ts'
import type { FamilyNotice } from '../types/familyNotice.ts'

const sampleResult: FamilyValidationResult = validateFamilyInput(sampleFamily)
const sampleData = sampleResult.success ? sampleResult.data : undefined
const sampleErrors = sampleResult.success ? [] : sampleResult.errors

export interface FamilyWorkspace {
  familyData: FamilyData | undefined
  avatarUrls: ReadonlyMap<string, string>
  selectedPersonId: string | null
  selectedPerson: Person | undefined
  selectedRelatives: PersonRelatives | undefined
  selectedAvatarUrl: string | undefined
  notice: FamilyNotice | undefined
  onFamilyFolderSelected: (files: File[]) => void
  onSelectedPersonChange: (personId: string | null) => void
  onCloseSelectedPerson: () => void
}

function describeFamily(data: FamilyData): string {
  const peopleCount = Object.keys(data.people).length
  const peopleLabel = peopleCount === 1 ? 'person' : 'people'
  return `${data.meta.title}: ${peopleCount} ${peopleLabel}`
}

export function useFamilyWorkspace(): FamilyWorkspace {
  const [familyData, setFamilyData] = useState<FamilyData | undefined>()
  const [avatarUrls, setAvatarUrls] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  )
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null)
  const [notice, setNotice] = useState<FamilyNotice | undefined>()
  const importRequestId = useRef(0)
  const noticeId = useRef(0)
  const persistenceQueue = useRef<Promise<void>>(Promise.resolve())
  const initialRestore = useRef<Promise<void>>(Promise.resolve())

  function publishNotice(
    kind: FamilyNotice['kind'],
    message: string,
    issues: ValidationIssue[] = [],
  ): void {
    noticeId.current += 1
    setNotice({ id: noticeId.current, kind, message, issues })
  }

  function showDefaultFamily(): void {
    if (sampleResult.success) {
      publishNotice(
        sampleResult.warnings.length > 0 ? 'warning' : 'success',
        `${describeFamily(sampleResult.data)} loaded.`,
        sampleResult.warnings,
      )
    } else {
      publishNotice('error', 'Sample data validation failed.', sampleResult.errors)
    }
  }

  function showSampleFallback(message: string, issues: ValidationIssue[]): void {
    setFamilyData(sampleData)
    if (importRequestId.current > 0) return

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

  useEffect(() => {
    let active = true

    async function restoreFamily(): Promise<void> {
      try {
        const savedFamily = await loadLastFamily()
        if (!active) return

        if (!savedFamily) {
          setFamilyData(sampleData)
          if (importRequestId.current === 0) showDefaultFamily()
          return
        }

        const result = validateFamilyInput(savedFamily.data)
        if (!result.success) {
          showSampleFallback(
            'Saved family data could not be restored.',
            [...result.errors, ...result.warnings],
          )
          return
        }

        const assets = createAvatarAssetsFromBlobs(
          new Map(savedFamily.avatarBlobs),
        )
        if (!active) {
          revokeAvatarUrls(assets.avatarUrls.values())
          return
        }

        setFamilyData(result.data)
        setAvatarUrls(assets.avatarUrls)
        if (importRequestId.current === 0) {
          publishNotice(
            result.warnings.length > 0 ? 'warning' : 'success',
            `Restored ${describeFamily(result.data)} from this browser.`,
            result.warnings,
          )
        }
      } catch (error: unknown) {
        if (!active) return
        showSampleFallback(
          'Could not restore the last family.',
          [
            toValidationIssue(
              error,
              'savedFamily',
              'The browser could not restore saved family data.',
            ),
          ],
        )
      }
    }

    initialRestore.current = restoreFamily()
    return () => {
      active = false
    }
  }, [])

  useEffect(
    () => () => revokeAvatarUrls(avatarUrls.values()),
    [avatarUrls],
  )

  function persistImportedFamily(
    data: FamilyData,
    avatarBlobs: ReadonlyMap<string, Blob>,
  ): Promise<void> {
    const save = persistenceQueue.current
      .catch(() => undefined)
      .then(() => saveLastFamily(data, avatarBlobs))
    persistenceQueue.current = save
    return save
  }

  function handleFamilyFolderSelected(files: File[]): void {
    const requestId = importRequestId.current + 1
    importRequestId.current = requestId
    if (!familyData) setFamilyData(sampleData)
    publishNotice('loading', 'Reading family folder...')

    void loadFamilyFolder(requestId, files)
  }

  async function loadFamilyFolder(
    requestId: number,
    files: File[],
  ): Promise<void> {
    await initialRestore.current
    if (requestId !== importRequestId.current) return

    const result = await readFamilyFolder(files)
    if (requestId !== importRequestId.current) {
      if (result.success) revokeAvatarUrls(result.assets.avatarUrls.values())
      return
    }

    if (!result.success) {
      publishNotice(
        'error',
        'Could not load the selected folder; the current graph was kept.',
        [...result.errors, ...result.warnings],
      )
      return
    }

    setAvatarUrls(result.assets.avatarUrls)
    setFamilyData(result.data)
    setSelectedPersonId(null)

    try {
      await persistImportedFamily(result.data, result.assets.avatarBlobs)
    } catch (error: unknown) {
      if (requestId !== importRequestId.current) return
      publishNotice(
        'warning',
        `Loaded ${describeFamily(result.data)}, but it could not be saved for next time.`,
        [
          toValidationIssue(
            error,
            'savedFamily',
            'The browser could not save family data.',
          ),
        ],
      )
      return
    }

    if (requestId !== importRequestId.current) return
    publishNotice(
      result.warnings.length > 0 ? 'warning' : 'success',
      `Loaded ${describeFamily(result.data)} from ${result.familyFileName}.`,
      result.warnings,
    )
  }

  const selectedPerson =
    familyData && selectedPersonId ? familyData.people[selectedPersonId] : undefined
  const selectedRelatives =
    familyData && selectedPerson
      ? getPersonRelatives(familyData, selectedPerson.id)
      : undefined
  const selectedAvatarUrl =
    selectedPerson?.avatar ? avatarUrls.get(selectedPerson.avatar) : undefined

  return {
    familyData,
    avatarUrls,
    selectedPersonId,
    selectedPerson,
    selectedRelatives,
    selectedAvatarUrl,
    notice,
    onFamilyFolderSelected: handleFamilyFolderSelected,
    onSelectedPersonChange: setSelectedPersonId,
    onCloseSelectedPerson: () => setSelectedPersonId(null),
  }
}
