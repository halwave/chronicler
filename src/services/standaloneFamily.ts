import type { FamilyData } from '../family/schema.ts'

export const STANDALONE_FAMILY_ELEMENT_ID = 'chronicler-export-data'

const exportFormat = 'chronicler-standalone-family'
const exportVersion = 1
const exportElementPattern =
  /<script\b(?=[^>]*\bid=["']chronicler-export-data["'])(?=[^>]*\btype=["']application\/json["'])[^>]*>[\s\S]*?<\/script>/i

interface ExportedAsset {
  path: string
  mimeType: string
  content: string
}

export interface EmbeddedFamily {
  data: unknown
  avatarBlobs: ReadonlyMap<string, Blob>
}

export async function loadDevelopmentStandaloneTemplate(): Promise<string> {
  const response = await fetch('/__chronicler/standalone-template')
  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || 'Could not prepare the standalone viewer.')
  }

  return response.text()
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function encodeBlob(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const chunks: string[] = []
  const chunkSize = 0x8000

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    chunks.push(
      String.fromCharCode(...bytes.subarray(offset, offset + chunkSize)),
    )
  }

  return btoa(chunks.join(''))
}

function escapeJsonForHtml(value: unknown): string {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) => {
    const escapes: Record<string, string> = {
      '<': '\\u003c',
      '>': '\\u003e',
      '&': '\\u0026',
      '\u2028': '\\u2028',
      '\u2029': '\\u2029',
    }
    return escapes[character] ?? character
  })
}

function hasExternalResources(html: string): boolean {
  const htmlWithScriptBodiesRemoved = html.replace(
    /(<script\b[^>]*>)[\s\S]*?<\/script>/gi,
    '$1',
  )
  const tags =
    htmlWithScriptBodiesRemoved.match(/<(?:script|link)\b[^>]*>/gi) ?? []
  return tags.some((tag) => {
    const resource = tag.match(/\b(?:src|href)\s*=\s*["']([^"']+)["']/i)?.[1]
    return resource !== undefined && !resource.startsWith('data:')
  })
}

export async function createStandaloneFamilyHtml(
  templateHtml: string,
  data: FamilyData,
  avatarBlobs: ReadonlyMap<string, Blob>,
): Promise<string> {
  if (hasExternalResources(templateHtml)) {
    throw new Error('Build the standalone viewer before exporting a family.')
  }

  if (!exportElementPattern.test(templateHtml)) {
    throw new Error('The standalone viewer is missing its family data slot.')
  }

  const assets: ExportedAsset[] = []
  for (const [path, blob] of avatarBlobs) {
    assets.push({
      path,
      mimeType: blob.type || 'application/octet-stream',
      content: await encodeBlob(blob),
    })
  }

  const payload = escapeJsonForHtml({
    format: exportFormat,
    version: exportVersion,
    familyData: data,
    assets,
  })

  return templateHtml.replace(
    exportElementPattern,
    () =>
      `<script id="${STANDALONE_FAMILY_ELEMENT_ID}" type="application/json">${payload}</script>`,
  )
}

export function parseEmbeddedFamily(text: string): EmbeddedFamily {
  let payload: unknown
  try {
    payload = JSON.parse(text)
  } catch {
    throw new Error('The embedded family data is not valid JSON.')
  }

  if (
    !isRecord(payload) ||
    payload.format !== exportFormat ||
    payload.version !== exportVersion ||
    !('familyData' in payload) ||
    !Array.isArray(payload.assets)
  ) {
    throw new Error('The embedded family data has an unsupported format.')
  }

  const avatarBlobs = new Map<string, Blob>()
  for (const asset of payload.assets) {
    if (
      !isRecord(asset) ||
      typeof asset.path !== 'string' ||
      asset.path.length === 0 ||
      typeof asset.mimeType !== 'string' ||
      typeof asset.content !== 'string' ||
      avatarBlobs.has(asset.path)
    ) {
      throw new Error('The embedded family contains an invalid image asset.')
    }

    let binary: string
    try {
      binary = atob(asset.content)
    } catch {
      throw new Error(`The embedded image "${asset.path}" is not valid base64.`)
    }

    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0),
    )
    avatarBlobs.set(asset.path, new Blob([bytes], { type: asset.mimeType }))
  }

  return { data: payload.familyData, avatarBlobs }
}

export function downloadStandaloneFamily(html: string, title: string): void {
  const safeTitle =
    title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
    'family'
  const fileName = `chronicler-${safeTitle}.family.html`
  const url = URL.createObjectURL(
    new Blob([html], { type: 'text/html;charset=utf-8' }),
  )
  const anchor = document.createElement('a')

  anchor.download = fileName
  anchor.href = url
  anchor.hidden = true
  document.body.append(anchor)

  try {
    anchor.click()
  } finally {
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
