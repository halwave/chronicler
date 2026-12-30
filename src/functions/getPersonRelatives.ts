import type { FamilyData, Person } from '../family/schema.ts'

export interface PersonRelatives {
  biologicalParents: Person[]
  otherParents: Person[]
  partners: Person[]
  children: Person[]
}

function peopleForIds(
  ids: Set<string>,
  people: Record<string, Person>,
): Person[] {
  return [...ids].map((id) => people[id])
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
    biologicalParents: peopleForIds(biologicalParentIds, data.people),
    otherParents: peopleForIds(otherParentIds, data.people),
    partners: peopleForIds(partnerIds, data.people),
    children: peopleForIds(childIds, data.people),
  }
}
