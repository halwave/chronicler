import type { FamilyData } from './schema.ts'

export interface PersonRelatives {
  biologicalParentIds: string[]
  otherParentIds: string[]
  partnerIds: string[]
  childIds: string[]
}

export function getPersonRelatives(
  data: FamilyData,
  personId: string,
): PersonRelatives {
  const biologicalParentIds = new Set<string>()
  const otherParentIds = new Set<string>()
  const partnerIds = new Set<string>()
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

  for (const union of Object.values(data.unions)) {
    if (!union.partners.includes(personId)) continue
    for (const partnerId of union.partners) {
      if (partnerId !== personId) partnerIds.add(partnerId)
    }
  }

  return {
    biologicalParentIds: [...biologicalParentIds],
    otherParentIds: [...otherParentIds],
    partnerIds: [...partnerIds],
    childIds: [...childIds],
  }
}
