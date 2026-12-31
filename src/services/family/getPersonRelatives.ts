import type { FamilyData } from './schema.ts'

export interface PersonRelatives {
  biologicalParentIds: string[]
  otherParentIds: string[]
  partners: { personId: string; unionIds: string[] }[]
  childIds: string[]
}

export function getPersonRelatives(
  data: FamilyData,
  personId: string,
): PersonRelatives {
  const biologicalParentIds = new Set<string>()
  const otherParentIds = new Set<string>()
  const partnerUnionIds = new Map<string, string[]>()
  const childIds = new Set<string>()

  for (const group of data.parentGroups) {
    for (const parent of group.parents) {
      if (group.childId === personId) {
        if (parent.kind === 'biological') {
          biologicalParentIds.add(parent.parentId)
        } else {
          otherParentIds.add(parent.parentId)
        }
      }
      if (parent.parentId === personId) childIds.add(group.childId)
    }
  }

  for (const [unionId, union] of Object.entries(data.unions)) {
    if (!union.partners.includes(personId)) continue
    for (const partnerId of union.partners) {
      if (partnerId === personId) continue

      const unionIds = partnerUnionIds.get(partnerId) ?? []
      unionIds.push(unionId)
      partnerUnionIds.set(partnerId, unionIds)
    }
  }

  return {
    biologicalParentIds: [...biologicalParentIds],
    otherParentIds: [...otherParentIds],
    partners: [...partnerUnionIds].map(([partnerId, unionIds]) => ({
      personId: partnerId,
      unionIds,
    })),
    childIds: [...childIds],
  }
}
