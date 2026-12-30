import { describe, expect, it } from 'vitest'
import type { FamilyData } from '../family/schema.ts'
import { createFamilyGraph } from '../functions/createFamilyGraph.ts'
import { arrangeFamilyGraphRows } from './arrangeFamilyGraphRows.ts'

function createPerson(id: string): FamilyData['people'][string] {
  return {
    id,
    name: id,
    birthDate: '1980-01-01',
  }
}

function createUnion(
  id: string,
  firstPartner: string,
  secondPartner: string,
): FamilyData['unions'][string] {
  return {
    id,
    partners: [firstPartner, secondPartner],
    status: 'married' as const,
    startDate: '2000-01-01',
    endDate: null,
  }
}

describe('family graph row arrangement', () => {
  it('keeps siblings together and places their spouses at the outside edges', () => {
    const data: FamilyData = {
      meta: { title: 'Test family' },
      people: Object.fromEntries(
        [
          'parent1',
          'parent2',
          'sibling1',
          'sibling2',
          'sibling3',
          'spouse1',
          'spouse3',
        ].map((id) => [id, createPerson(id)]),
      ),
      unions: {
        parents: createUnion('parents', 'parent1', 'parent2'),
        firstSpouse: createUnion('firstSpouse', 'sibling1', 'spouse1'),
        thirdSpouse: createUnion('thirdSpouse', 'sibling3', 'spouse3'),
      },
      parentGroups: ['sibling1', 'sibling2', 'sibling3'].map((childId) => ({
        childId,
        unionId: 'parents',
        parents: [
          {
            parentId: 'parent1',
            kind: 'biological' as const,
          },
          {
            parentId: 'parent2',
            kind: 'biological' as const,
          },
        ],
      })),
    }
    const graph = createFamilyGraph(data)
    const xByPersonId: Record<string, number> = {
      parent1: 0,
      parent2: 300,
      sibling1: 0,
      spouse1: 300,
      sibling2: 600,
      sibling3: 900,
      spouse3: 1200,
    }
    const positionedNodes = graph.nodes.map((node) => {
      const personId = node.type === 'person' ? node.data.person.id : undefined
      return {
        ...node,
        position: {
          x: personId ? (xByPersonId[personId] ?? 0) : 0,
          y: personId === 'parent1' || personId === 'parent2' ? 0 : 100,
        },
      }
    })

    const arranged = arrangeFamilyGraphRows(data, positionedNodes)
    const rowOrder = arranged
      .filter((node) => node.type === 'person' && node.position.y === 100)
      .sort((first, second) => first.position.x - second.position.x)
      .map((node) => (node.type === 'person' ? node.data.person.id : ''))

    expect(rowOrder).toEqual([
      'spouse1',
      'sibling1',
      'sibling2',
      'sibling3',
      'spouse3',
    ])
    expect(
      Math.abs(
        rowOrder.indexOf('spouse1') - rowOrder.indexOf('sibling1'),
      ),
    ).toBe(1)
    expect(
      Math.abs(
        rowOrder.indexOf('sibling3') - rowOrder.indexOf('spouse3'),
      ),
    ).toBe(1)
  })
})
