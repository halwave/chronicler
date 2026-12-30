import { describe, expect, it } from 'vitest'
import { sampleFamilyData } from '../test/sampleFamily.ts'
import {
  createStandaloneFamilyHtml,
  parseEmbeddedFamily,
  STANDALONE_FAMILY_ELEMENT_ID,
} from './standaloneFamily.ts'

const templateHtml = `<!doctype html><html><head><script id="${STANDALONE_FAMILY_ELEMENT_ID}" type="application/json"></script><script type="module">void 0</script></head><body><div id="root"></div></body></html>`

describe('standalone family export', () => {
  it('embeds family data and matched image blobs in a standalone HTML file', async () => {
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
    const image = new Blob([new Uint8Array([0, 1, 2, 255])], {
      type: 'image/webp',
    })
    const html = await createStandaloneFamilyHtml(
      templateHtml,
      familyData,
      new Map([['photos/p1.webp', image]]),
    )
    const payloadText = html.match(
      /<script id="chronicler-export-data" type="application\/json">([\s\S]*?)<\/script>/,
    )?.[1]

    if (!payloadText) throw new Error('The export payload was not embedded.')
    expect(html).not.toContain('</script><script>run()')

    const embedded = parseEmbeddedFamily(payloadText)
    const embeddedImage = embedded.avatarBlobs.get('photos/p1.webp')
    if (!embeddedImage) throw new Error('The exported image was not embedded.')

    expect(embedded.data).toEqual(familyData)
    expect(embeddedImage.type).toBe('image/webp')
    expect([...new Uint8Array(await embeddedImage.arrayBuffer())]).toEqual([
      0,
      1,
      2,
      255,
    ])
  })

  it('rejects an HTML template that still depends on external resources', async () => {
    await expect(
      createStandaloneFamilyHtml(
        '<html><script src="/src/main.tsx"></script></html>',
        sampleFamilyData,
        new Map(),
      ),
    ).rejects.toThrow('Build the standalone viewer before exporting a family.')
  })

  it('ignores resource-like markup inside inline scripts', async () => {
    const template = `${templateHtml}<script>const markup = '<link rel="stylesheet" href="%s">'</script>`

    await expect(
      createStandaloneFamilyHtml(template, sampleFamilyData, new Map()),
    ).resolves.toContain('chronicler-standalone-family')
  })

  it('rejects unsupported embedded payload versions', () => {
    expect(() =>
      parseEmbeddedFamily(
        JSON.stringify({
          format: 'chronicler-standalone-family',
          version: 2,
          familyData: sampleFamilyData,
          assets: [],
        }),
      ),
    ).toThrow('The embedded family data has an unsupported format.')
  })
})
