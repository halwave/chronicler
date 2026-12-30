import { describe, expect, it, vi } from 'vitest'
import {
  PERSON_PARTNER_SOURCE_HANDLE_ID,
  PERSON_PARTNER_TARGET_HANDLE_ID,
} from '../constants/graph.ts'
import { sampleFamilyData } from '../test/sampleFamily.ts'
import { getGraphNodeId } from '../functions/createFamilyGraph.ts'
import { layoutFamilyGraph } from './layoutFamilyGraph.ts'

vi.mock('elkjs/lib/elk-api.js', () => ({
  default: class {
    async layout(input: { children?: Array<{ id: string }> }) {
      return {
        children: (input.children ?? []).map((node, index) => ({
          id: node.id,
          x: index * 100,
          y: index * 80,
        })),
      }
    }
  },
}))

describe('family graph layout', () => {
  it('centers each union node between its partners', async () => {
    const graph = await layoutFamilyGraph(sampleFamilyData, new Map())
    const nodesById = new Map(graph.nodes.map((node) => [node.id, node]))

    for (const [unionId, union] of Object.entries(sampleFamilyData.unions)) {
      const [firstPartnerId, secondPartnerId] = union.partners
      const firstPartner = nodesById.get(
        getGraphNodeId('person', firstPartnerId),
      )
      const secondPartner = nodesById.get(
        getGraphNodeId('person', secondPartnerId),
      )
      const unionNode = nodesById.get(getGraphNodeId('union', unionId))

      if (
        firstPartner?.type !== 'person' ||
        secondPartner?.type !== 'person' ||
        unionNode?.type !== 'union' ||
        firstPartner.width === undefined ||
        secondPartner.width === undefined ||
        unionNode.width === undefined
      ) {
        throw new Error(`Missing graph nodes for union "${unionId}".`)
      }

      const partnerMidpoint =
        (firstPartner.position.x +
          firstPartner.width / 2 +
          secondPartner.position.x +
          secondPartner.width / 2) /
        2

      expect(unionNode.position.x + unionNode.width / 2).toBeCloseTo(
        partnerMidpoint,
      )
    }
  })

  it('routes childless union edges horizontally between partners', async () => {
    const data = {
      ...sampleFamilyData,
      people: {
        ...sampleFamilyData.people,
        p10: { ...sampleFamilyData.people.p1, id: 'p10' },
        p11: { ...sampleFamilyData.people.p2, id: 'p11' },
      },
      unions: {
        ...sampleFamilyData.unions,
        u5: {
          id: 'u5',
          partners: ['p10', 'p11'] as [string, string],
          status: 'married' as const,
          startDate: '2020-01-01',
          endDate: null,
        },
      },
    }
    const graph = await layoutFamilyGraph(data, new Map())
    const partnerEdge = graph.edges.find(
      (edge) =>
        edge.data?.relationship === 'union-partner' && edge.id.includes('u5'),
    )
    const sourceNode = graph.nodes.find(
      (node) => node.id === partnerEdge?.source,
    )
    const targetNode = graph.nodes.find(
      (node) => node.id === partnerEdge?.target,
    )

    expect(partnerEdge?.sourceHandle).toBe(PERSON_PARTNER_SOURCE_HANDLE_ID)
    expect(partnerEdge?.targetHandle).toBe(PERSON_PARTNER_TARGET_HANDLE_ID)
    expect(sourceNode?.position.x).toBeLessThan(targetNode?.position.x ?? 0)
  })
})
