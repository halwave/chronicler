import { describe, expect, it } from 'vitest'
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
    const unionNodes = graph.nodes.filter((node) => node.type === 'union')
    const unionToChildEdges = parentEdges.filter((edge) =>
      edge.source.startsWith('union:'),
    )

    expect(graph.nodes).toHaveLength(13)
    expect(partnerEdges).toHaveLength(8)
    expect(parentEdges).toHaveLength(6)
    expect(unionToChildEdges).toHaveLength(4)
    expect(
      unionNodes.every(
        (node) => node.selectable === false && node.focusable === false,
      ),
    ).toBe(true)
    expect(
      graph.nodes.some((node) => node.id === getGraphNodeId('person', 'p1')),
    ).toBe(true)

    const biologicalEdge = parentEdges.find(
      (edge) =>
        edge.source === getGraphNodeId('union', 'u2') &&
        edge.target === getGraphNodeId('person', 'p6'),
    )
    const otherParentEdges = parentEdges.filter(
      (edge) =>
        [getGraphNodeId('person', 'p5'), getGraphNodeId('person', 'p9')].includes(
          edge.source,
        ) && edge.target === getGraphNodeId('person', 'p6'),
    )

    expect(biologicalEdge?.data).toMatchObject({ parentKind: 'biological' })
    expect(biologicalEdge?.style).toBeUndefined()
    expect(otherParentEdges).toHaveLength(2)
    for (const edge of otherParentEdges) {
      expect(edge.data).toMatchObject({ parentKind: 'other' })
      expect(edge.style).toMatchObject({
        strokeDasharray: '2 4',
        strokeLinecap: 'round',
      })
    }
  })

  it('marks a union-child edge as other when its parent group has mixed kinds', () => {
    const parentGroups = sampleFamilyData.parentGroups.map((group) =>
      group.childId === 'p6' && group.unionId === 'u2'
        ? {
            ...group,
            parents: group.parents.map((parent) =>
              parent.parentId === 'p3'
                ? { ...parent, kind: 'step' as const }
                : parent,
            ),
          }
        : group,
    )
    const graph = createFamilyGraph({ ...sampleFamilyData, parentGroups })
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

  it('connects childless union partners directly without a union node', () => {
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
    const graph = createFamilyGraph(data)
    const firstPartnerId = getGraphNodeId('person', 'p10')
    const secondPartnerId = getGraphNodeId('person', 'p11')
    const partnerEdge = graph.edges.find(
      (edge) =>
        edge.source === firstPartnerId && edge.target === secondPartnerId,
    )

    expect(
      graph.nodes.some(
        (node) => node.id === getGraphNodeId('union', 'u5'),
      ),
    ).toBe(false)
    expect(partnerEdge?.data).toMatchObject({ relationship: 'union-partner' })
  })

  it('connects parents directly when no union is supplied', () => {
    const [firstGroup, ...remainingGroups] = sampleFamilyData.parentGroups
    if (!firstGroup) {
      throw new Error('Sample family data must contain a parent group.')
    }
    const firstParent = firstGroup.parents[0]
    if (!firstParent) throw new Error('Sample parent group must contain a parent.')

    const { unionId: _unionId, ...directGroup } = firstGroup
    const graph = createFamilyGraph({
      ...sampleFamilyData,
      parentGroups: [directGroup, ...remainingGroups],
    })

    expect(
      graph.edges.some(
        (edge) =>
          edge.source === getGraphNodeId('person', firstParent.parentId) &&
          edge.target === getGraphNodeId('person', firstGroup.childId) &&
          edge.data?.relationship === 'parent' &&
          edge.data?.parentKind === 'biological',
      ),
    ).toBe(true)
  })
})
