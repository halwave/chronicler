import type { FamilyData } from '../family/schema.ts'

export interface AvatarAssets {
  avatarUrls: ReadonlyMap<string, string>
  objectUrls: string[]
}

export function revokeAvatarUrls(objectUrls: readonly string[]): void {
  for (const objectUrl of objectUrls) {
    URL.revokeObjectURL(objectUrl)
  }
}

export function createAvatarAssets(
  files: Iterable<File>,
  familyFile: File,
  data: FamilyData,
): AvatarAssets {
  const avatarUrls = new Map<string, string>()
  const objectUrls: string[] = []
  const familyPath = familyFile.webkitRelativePath
  const rootFolderEnd = familyPath.indexOf('/')
  if (rootFolderEnd < 0) {
    return { avatarUrls, objectUrls }
  }

  const familyRelativePath = familyPath.slice(rootFolderEnd + 1)
  const familyDirectoryEnd = familyRelativePath.lastIndexOf('/')
  const familyDirectory =
    familyDirectoryEnd < 0 ? '' : familyRelativePath.slice(0, familyDirectoryEnd)
  const filesByPath = new Map<string, File>()

  for (const file of files) {
    const filePath = file.webkitRelativePath
    const fileRootFolderEnd = filePath.indexOf('/')
    if (fileRootFolderEnd < 0) continue

    const fileRootFolder = filePath.slice(0, fileRootFolderEnd)
    if (fileRootFolder !== familyPath.slice(0, rootFolderEnd)) continue

    const fileRelativePath = filePath.slice(fileRootFolderEnd + 1)
    if (familyDirectory && !fileRelativePath.startsWith(`${familyDirectory}/`)) {
      continue
    }

    const relativePath = familyDirectory
      ? fileRelativePath.slice(familyDirectory.length + 1)
      : fileRelativePath
    if (!relativePath || filesByPath.has(relativePath)) continue
    filesByPath.set(relativePath, file)
  }

  try {
    for (const person of Object.values(data.people)) {
      const avatarPath = person.avatar
      if (!avatarPath || avatarUrls.has(avatarPath)) continue

      const file = filesByPath.get(avatarPath)
      if (!file) continue

      const objectUrl = URL.createObjectURL(file)
      avatarUrls.set(avatarPath, objectUrl)
      objectUrls.push(objectUrl)
    }
  } catch (error: unknown) {
    revokeAvatarUrls(objectUrls)
    throw error
  }

  return { avatarUrls, objectUrls }
}
