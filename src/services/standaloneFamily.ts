import type { FamilyData } from '../family/schema.ts'

export const STANDALONE_FAMILY_ELEMENT_ID = 'chronicler-export-data'

const exportFormat = 'chronicler-standalone-family'
const exportVersion = 2
const exportElementPattern =
  /<script\b(?=[^>]*\bid=["']chronicler-export-data["'])(?=[^>]*\btype=["']application\/json["'])[^>]*>[\s\S]*?<\/script>/i

export interface EmbeddedFamily {
  data: unknown
}

export function getEmbeddedFamilyText(): string | undefined {
  if (typeof document === 'undefined') return undefined

  const text = document
    .getElementById(STANDALONE_FAMILY_ELEMENT_ID)
    ?.textContent?.trim()
  return text || undefined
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

function escapeJsonForHtml(value: unknown): string {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) => {
    const escapes: Record<string, string> = {
      '<': '\\u003c',
      '>': '\\u003e',
      '&': '\\u0026',
      '\u2028': '\\u2028',
      '\u2029': '\\u2029',
    }
    return escapes[character]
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
): Promise<string> {
  if (hasExternalResources(templateHtml)) {
    throw new Error('Build the standalone viewer before exporting a family.')
  }

  if (!exportElementPattern.test(templateHtml)) {
    throw new Error('The standalone viewer is missing its family data slot.')
  }

  const payload = escapeJsonForHtml({
    format: exportFormat,
    version: exportVersion,
    familyData: data,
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
    (payload.version !== 1 && payload.version !== exportVersion) ||
    !('familyData' in payload)
  ) {
    throw new Error('The embedded family data has an unsupported format.')
  }

  return { data: payload.familyData }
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
