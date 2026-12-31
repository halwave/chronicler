import { describe, expect, it } from 'vitest'
import { getSampleFamilyData } from '../family/sampleFamily.ts'
import { createFamilyGraph, getGraphNodeId } from './createFamilyGraph.ts'
import { getFamilyNeighborhood } from './getFamilyNeighborhood.ts'

describe('family graph neighborhood', () => {
  it('includes immediate relationships and the connecting union paths', () => {
    const graph = createFamilyGraph(getSampleFamilyData())
    const selectedNodeId = getGraphNodeId('person', 'p3')
    const neighborhood = getFamilyNeighborhood(selectedNodeId, graph.edges)

    expect(neighborhood.nodeIds).toEqual(
      new Set([
        selectedNodeId,
        getGraphNodeId('union', 'u1'),
        getGraphNodeId('union', 'u2'),
        getGraphNodeId('union', 'u3'),
        ...['p1', 'p2', 'p4', 'p5', 'p6', 'p7'].map((personId) =>
          getGraphNodeId('person', personId),
        ),
      ]),
    )
    expect(neighborhood.edgeIds.size).toBe(9)
  })
})
