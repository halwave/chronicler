import type { FamilyData, FamilyUnion } from '../family/schema.ts'
import { getGraphNodeId } from '../functions/createFamilyGraph.ts'
import type { FamilyGraphNode } from '../types/graph.ts'

interface RowRelation {
  firstId: string
  secondId: string
  priority: 'partner' | 'sibling'
  distance: number
}

interface OutsidePartnerGroup {
  siblingIds: string[]
  siblingIdSet: ReadonlySet<string>
  originalCenter: number
  rules: { outsiderId: string; side: -1 | 1 }[]
}

function orientationEndingAt(ids: string[], id: string): string[] | undefined {
  if (ids.at(-1) === id) return ids
  if (ids[0] === id) return [...ids].reverse()
  return undefined
}

function orientationStartingAt(ids: string[], id: string): string[] | undefined {
  if (ids[0] === id) return ids
  if (ids.at(-1) === id) return [...ids].reverse()
  return undefined
}

function getOutsideSide(
  siblingCenter: number,
  outsiderId: string,
  originalIndex: ReadonlyMap<string, number>,
): -1 | 1 {
  return originalIndex.get(outsiderId)! < siblingCenter ? -1 : 1
}

function getOrderScore(
  ids: string[],
  originalIndex: ReadonlyMap<string, number>,
  outsidePartnerGroups: OutsidePartnerGroup[],
): [number, number] {
  const indexById = new Map(ids.map((id, index) => [id, index]))
  let sideMismatches = 0

  for (const group of outsidePartnerGroups) {
    const siblingIndices = group.siblingIds
      .map((id) => indexById.get(id)!)

    const siblingMin = siblingIndices.reduce(
      (minimum, index) => Math.min(minimum, index),
      Number.POSITIVE_INFINITY,
    )
    const siblingMax = siblingIndices.reduce(
      (maximum, index) => Math.max(maximum, index),
      Number.NEGATIVE_INFINITY,
    )
    const siblingCenter =
      siblingIndices.reduce((total, index) => total + index, 0) /
      siblingIndices.length

    for (const rule of group.rules) {
      const outsiderIndex = indexById.get(rule.outsiderId)!

      const actualSide = outsiderIndex < siblingCenter ? -1 : 1
      if (
        (outsiderIndex > siblingMin && outsiderIndex < siblingMax) ||
        actualSide !== rule.side
      ) {
        sideMismatches += 1
      }
    }
  }

  const movement = ids.reduce(
    (total, id, index) =>
      total + Math.abs(index - originalIndex.get(id)!),
    0,
  )
  return [sideMismatches, movement]
}

function isBetterOrder(
  candidate: string[],
  current: string[],
  originalIndex: ReadonlyMap<string, number>,
  outsidePartnerGroups: OutsidePartnerGroup[],
): boolean {
  const [candidateSideMismatches, candidateMovement] = getOrderScore(
    candidate,
    originalIndex,
    outsidePartnerGroups,
  )
  const [currentSideMismatches, currentMovement] = getOrderScore(
    current,
    originalIndex,
    outsidePartnerGroups,
  )
  if (candidateSideMismatches !== currentSideMismatches) {
    return candidateSideMismatches < currentSideMismatches
  }
  if (candidateMovement !== currentMovement) {
    return candidateMovement < currentMovement
  }
  return (
    originalIndex.get(candidate[0]!)! < originalIndex.get(current[0]!)!
  )
}

function createOrderedRow(
  originalIds: string[],
  relations: RowRelation[],
  outsidePartnerGroups: OutsidePartnerGroup[],
): string[] {
  const originalIndex = new Map(originalIds.map((id, index) => [id, index]))
  const segmentById = new Map(originalIds.map((id) => [id, [id]]))

  for (const relation of relations) {
    const firstSegment = segmentById.get(relation.firstId)!
    const secondSegment = segmentById.get(relation.secondId)!
    if (firstSegment === secondSegment) continue

    const firstEndingAtPartner = orientationEndingAt(
      firstSegment,
      relation.firstId,
    )
    const secondStartingAtPartner = orientationStartingAt(
      secondSegment,
      relation.secondId,
    )
    const secondEndingAtPartner = orientationEndingAt(
      secondSegment,
      relation.secondId,
    )
    const firstStartingAtPartner = orientationStartingAt(
      firstSegment,
      relation.firstId,
    )
    if (
      !firstEndingAtPartner ||
      !secondStartingAtPartner ||
      !secondEndingAtPartner ||
      !firstStartingAtPartner
    ) {
      continue
    }

    const firstOrder = [
      ...firstEndingAtPartner,
      ...secondStartingAtPartner,
    ]
    const secondOrder = [
      ...secondEndingAtPartner,
      ...firstStartingAtPartner,
    ]
    const mergedOrder = isBetterOrder(
      secondOrder,
      firstOrder,
      originalIndex,
      outsidePartnerGroups,
    )
      ? secondOrder
      : firstOrder

    for (const id of mergedOrder) segmentById.set(id, mergedOrder)
  }

  const segments = [...new Set(segmentById.values())]
  const orderedSegments = segments
    .map((segment) => {
      const reversed = [...segment].reverse()
      return isBetterOrder(reversed, segment, originalIndex, outsidePartnerGroups)
        ? reversed
        : segment
    })
    .sort(
      (first, second) =>
        first.reduce(
          (minimum, id) =>
            Math.min(minimum, originalIndex.get(id)!),
          Number.POSITIVE_INFINITY,
        ) -
        second.reduce(
          (minimum, id) =>
            Math.min(minimum, originalIndex.get(id)!),
          Number.POSITIVE_INFINITY,
        ),
    )

  return orderedSegments.flat()
}

export function arrangeFamilyGraphRows(
  data: FamilyData,
  nodes: FamilyGraphNode[],
): FamilyGraphNode[] {
  const peopleByRow = new Map<number, Extract<FamilyGraphNode, { type: 'person' }>[]>()
  const rowByPersonId = new Map<string, number>()
  for (const node of nodes) {
    if (node.type !== 'person') continue
    const row = peopleByRow.get(node.position.y) ?? []
    row.push(node)
    peopleByRow.set(node.position.y, row)
    rowByPersonId.set(node.data.person.id, node.position.y)
  }

  const unionsByRow = new Map<number, FamilyUnion[]>()
  for (const union of Object.values(data.unions)) {
    const [firstPartnerId, secondPartnerId] = union.partners
    const row = rowByPersonId.get(firstPartnerId)
    if (row === undefined || rowByPersonId.get(secondPartnerId) !== row) {
      continue
    }

    const rowUnions = unionsByRow.get(row) ?? []
    rowUnions.push(union)
    unionsByRow.set(row, rowUnions)
  }

  const childrenByParent = new Map<string, Set<string>>()
  for (const group of data.parentGroups) {
    for (const parent of group.parents) {
      const children = childrenByParent.get(parent.parentId) ?? new Set<string>()
      children.add(group.childId)
      childrenByParent.set(parent.parentId, children)
    }
  }

  const newXById = new Map<string, number>()
  for (const rowNodes of peopleByRow.values()) {
    const row = rowNodes[0]!.position.y
    const rowUnions = unionsByRow.get(row) ?? []
    const slots = [...rowNodes].sort(
      (first, second) => first.position.x - second.position.x,
    )
    const originalIds = slots.map((node) => node.id)
    const rowIds = new Set(originalIds)
    const originalIndex = new Map(originalIds.map((id, index) => [id, index]))
    const relations: RowRelation[] = []
    const relationKeys = new Set<string>()
    const siblingGroups: string[][] = []

    function addRelation(
      firstId: string,
      secondId: string,
      priority: RowRelation['priority'],
    ): void {
      const pair = [firstId, secondId].sort()
      const key = JSON.stringify(pair)
      if (relationKeys.has(key)) return
      relationKeys.add(key)
      relations.push({
        firstId,
        secondId,
        priority,
        distance: Math.abs(
          originalIndex.get(firstId)! - originalIndex.get(secondId)!,
        ),
      })
    }

    for (const union of rowUnions) {
      const [firstPartnerId, secondPartnerId] = union.partners
      const firstId = getGraphNodeId('person', firstPartnerId)
      const secondId = getGraphNodeId('person', secondPartnerId)
      addRelation(firstId, secondId, 'partner')
    }

    const seenSiblingGroups = new Set<string>()
    for (const children of childrenByParent.values()) {
      const siblingIds = [...children]
        .map((id) => getGraphNodeId('person', id))
        .filter((id) => rowIds.has(id))
        .sort(
          (first, second) =>
            originalIndex.get(first)! - originalIndex.get(second)!,
        )
      if (siblingIds.length < 2) continue

      const groupKey = JSON.stringify(siblingIds)
      if (seenSiblingGroups.has(groupKey)) continue
      seenSiblingGroups.add(groupKey)
      siblingGroups.push(siblingIds)

      for (let first = 0; first < siblingIds.length; first += 1) {
        for (let second = first + 1; second < siblingIds.length; second += 1) {
          addRelation(siblingIds[first]!, siblingIds[second]!, 'sibling')
        }
      }
    }

    relations.sort(
      (first, second) => {
        if (first.priority !== second.priority) {
          return first.priority === 'partner' ? -1 : 1
        }
        return first.distance - second.distance
      },
    )

    const outsidePartnerGroups: OutsidePartnerGroup[] = siblingGroups.map(
      (siblingIds) => ({
        siblingIds,
        siblingIdSet: new Set(siblingIds),
        originalCenter:
          siblingIds.reduce(
            (center, id) => center + originalIndex.get(id)!,
            0,
          ) / siblingIds.length,
        rules: [],
      }),
    )
    const groupsByPersonId = new Map<string, OutsidePartnerGroup[]>()
    for (const group of outsidePartnerGroups) {
      for (const siblingId of group.siblingIds) {
        const groups = groupsByPersonId.get(siblingId) ?? []
        groups.push(group)
        groupsByPersonId.set(siblingId, groups)
      }
    }

    for (const union of rowUnions) {
      const [firstPartnerId, secondPartnerId] = union.partners
      const firstId = getGraphNodeId('person', firstPartnerId)
      const secondId = getGraphNodeId('person', secondPartnerId)

      for (const group of groupsByPersonId.get(firstId) ?? []) {
        if (group.siblingIdSet.has(secondId)) continue
        group.rules.push({
          outsiderId: secondId,
          side: getOutsideSide(group.originalCenter, secondId, originalIndex),
        })
      }

      for (const group of groupsByPersonId.get(secondId) ?? []) {
        if (group.siblingIdSet.has(firstId)) continue
        group.rules.push({
          outsiderId: firstId,
          side: getOutsideSide(group.originalCenter, firstId, originalIndex),
        })
      }
    }

    const orderedIds = createOrderedRow(
      originalIds,
      relations,
      outsidePartnerGroups,
    )
    orderedIds.forEach((id, index) => {
      const slot = slots[index]!
      newXById.set(id, slot.position.x)
    })
  }

  return nodes.map((node) => {
    if (node.type !== 'person') return node
    return {
      ...node,
      position: { ...node.position, x: newXById.get(node.id)! },
    }
  })
}
