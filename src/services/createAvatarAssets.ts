export interface AvatarAssets {
  avatarUrls: ReadonlyMap<string, string>
  objectUrls: string[]
}

export function createAvatarAssets(files: Iterable<File>): AvatarAssets {
  const avatarUrls = new Map<string, string>()
  const objectUrls: string[] = []

  try {
    for (const file of files) {
      const rootFolderEnd = file.webkitRelativePath.indexOf('/')
      if (rootFolderEnd < 0) continue

      const relativePath = file.webkitRelativePath.slice(rootFolderEnd + 1)
      if (!relativePath || avatarUrls.has(relativePath)) continue

      const objectUrl = URL.createObjectURL(file)
      avatarUrls.set(relativePath, objectUrl)
      objectUrls.push(objectUrl)
    }
  } catch (error: unknown) {
    for (const objectUrl of objectUrls) {
      URL.revokeObjectURL(objectUrl)
    }
    throw error
  }

  return { avatarUrls, objectUrls }
}
