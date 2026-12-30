import { describe, expect, it } from 'vitest'
import sampleFamily from '../../sample-data/sample-family.json'
import { validateFamilyInput } from '../data/loader.ts'
import { createFamilyGraph, getGraphNodeId } from './createFamilyGraph.ts'

const validation = validateFamilyInput(sampleFamily)
if (!validation.success) throw new Error('Sample family data must be valid.')

describe('family graph model', () => {
  it('creates person, union, and deduplicated parent edges', () => {
    const graph = createFamilyGraph(validation.data)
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
  })

  it('connects parent links directly when no union is supplied', () => {
    const [firstLink, ...remainingLinks] = validation.data.parentLinks
    if (!firstLink) throw new Error('Sample family data must contain a parent link.')

    const { unionId: _unionId, ...directLink } = firstLink
    const graph = createFamilyGraph({
      ...validation.data,
      parentLinks: [directLink, ...remainingLinks],
    })

    expect(
      graph.edges.some(
        (edge) =>
          edge.source === getGraphNodeId('person', firstLink.parentId) &&
          edge.target === getGraphNodeId('person', firstLink.childId),
      ),
    ).toBe(true)
  })
})
