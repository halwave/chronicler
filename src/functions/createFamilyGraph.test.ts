import { describe, expect, it } from 'vitest'
import type { ParentLink } from '../family/schema.ts'
import { sampleFamilyData } from '../test/sampleFamily.ts'
import { createFamilyGraph, getGraphNodeId } from './createFamilyGraph.ts'

describe('family graph model', () => {
  it('creates person, union, and deduplicated parent edges', () => {
    const graph = createFamilyGraph(sampleFamilyData)
    const partnerEdges = graph.edges.filter(
      (edge) => edge.data?.relationship === 'union-partner',
    )
    const parentEdges = graph.edges.filter(
      (edge) => edge.data?.relationship === 'parent',
    )
    const unionToChildEdges = parentEdges.filter((edge) =>
      edge.source.startsWith('union:'),
    )

    expect(graph.nodes).toHaveLength(13)
    expect(partnerEdges).toHaveLength(8)
    expect(parentEdges).toHaveLength(6)
    expect(unionToChildEdges).toHaveLength(6)
    expect(
      graph.nodes.some((node) => node.id === getGraphNodeId('person', 'p1')),
    ).toBe(true)

    const biologicalEdge = parentEdges.find(
      (edge) =>
        edge.source === getGraphNodeId('union', 'u2') &&
        edge.target === getGraphNodeId('person', 'p6'),
    )
    const otherParentEdge = parentEdges.find(
      (edge) =>
        edge.source === getGraphNodeId('union', 'u3') &&
        edge.target === getGraphNodeId('person', 'p6'),
    )

    expect(biologicalEdge?.data).toMatchObject({ parentKind: 'biological' })
    expect(biologicalEdge?.style).toBeUndefined()
    expect(otherParentEdge?.data).toMatchObject({ parentKind: 'other' })
    expect(otherParentEdge?.style).toMatchObject({
      strokeDasharray: '2 4',
      strokeLinecap: 'round',
    })
  })

  it('marks a union-child edge as other when its parent links have mixed kinds', () => {
    const parentLinks = sampleFamilyData.parentLinks.map((link): ParentLink =>
      link.parentId === 'p3' && link.childId === 'p6'
        ? { ...link, kind: 'step' }
        : link,
    )
    const graph = createFamilyGraph({ ...sampleFamilyData, parentLinks })
    const edge = graph.edges.find(
      (candidate) =>
        candidate.source === getGraphNodeId('union', 'u2') &&
        candidate.target === getGraphNodeId('person', 'p6'),
    )

    expect(edge?.data).toMatchObject({ parentKind: 'other' })
    expect(edge?.style).toMatchObject({
      strokeDasharray: '2 4',
      strokeLinecap: 'round',
    })
  })

  it('connects parent links directly when no union is supplied', () => {
    const [firstLink, ...remainingLinks] = sampleFamilyData.parentLinks
    if (!firstLink) throw new Error('Sample family data must contain a parent link.')

    const { unionId: _unionId, ...directLink } = firstLink
    const graph = createFamilyGraph({
      ...sampleFamilyData,
      parentLinks: [directLink, ...remainingLinks],
    })

    expect(
      graph.edges.some(
        (edge) =>
          edge.source === getGraphNodeId('person', firstLink.parentId) &&
          edge.target === getGraphNodeId('person', firstLink.childId) &&
          edge.data?.relationship === 'parent' &&
          edge.data?.parentKind === 'biological',
      ),
    ).toBe(true)
  })
})
