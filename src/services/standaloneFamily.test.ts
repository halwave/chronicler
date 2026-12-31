import { describe, expect, it } from 'vitest'
import { sampleFamilyData } from '../test/sampleFamily.ts'
import {
  createStandaloneFamilyHtml,
  parseEmbeddedFamily,
  STANDALONE_FAMILY_ELEMENT_ID,
} from './standaloneFamily.ts'

const templateHtml = `<!doctype html><html><head><script id="${STANDALONE_FAMILY_ELEMENT_ID}" type="application/json"></script><script type="module">void 0</script></head><body><div id="root"></div></body></html>`

describe('standalone family export', () => {
  it('embeds family data without image assets in a standalone HTML file', async () => {
    const familyData = {
      ...sampleFamilyData,
      people: {
        ...sampleFamilyData.people,
        p1: {
          ...sampleFamilyData.people.p1,
          bio: 'Family notes: $& </script><script>run()</script>',
        },
      },
    }
    const html = await createStandaloneFamilyHtml(
      templateHtml,
      familyData,
    )
    const payloadText = html.match(
      /<script id="chronicler-export-data" type="application\/json">([\s\S]*?)<\/script>/,
    )?.[1]

    if (!payloadText) throw new Error('The export payload was not embedded.')
    expect(html).not.toContain('</script><script>run()')

    const embedded = parseEmbeddedFamily(payloadText)

    expect(embedded.data).toEqual(familyData)
    expect(JSON.parse(payloadText)).not.toHaveProperty('assets')
  })

  it('rejects an HTML template that still depends on external resources', async () => {
    await expect(
      createStandaloneFamilyHtml(
        '<html><script src="/src/main.tsx"></script></html>',
        sampleFamilyData,
      ),
    ).rejects.toThrow('Build the standalone viewer before exporting a family.')
  })

  it('ignores resource-like markup inside inline scripts', async () => {
    const template = `${templateHtml}<script>const markup = '<link rel="stylesheet" href="%s">'</script>`

    await expect(
      createStandaloneFamilyHtml(template, sampleFamilyData),
    ).resolves.toContain('chronicler-standalone-family')
  })

  it('rejects unsupported embedded payload versions', () => {
    expect(() =>
      parseEmbeddedFamily(
        JSON.stringify({
          format: 'chronicler-standalone-family',
          version: 3,
          familyData: sampleFamilyData,
        }),
      ),
    ).toThrow('The embedded family data has an unsupported format.')
  })

  it('loads legacy standalone exports and ignores their embedded image assets', () => {
    const embedded = parseEmbeddedFamily(
      JSON.stringify({
        format: 'chronicler-standalone-family',
        version: 1,
        familyData: sampleFamilyData,
        assets: [{ path: 'photos/p1.webp', content: 'legacy image data' }],
      }),
    )

    expect(embedded.data).toEqual(sampleFamilyData)
  })
})
