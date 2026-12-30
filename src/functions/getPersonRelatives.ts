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

  for (const link of data.parentLinks) {
    if (link.childId === personId) {
      if (link.kind === 'biological') {
        biologicalParentIds.add(link.parentId)
      } else {
        otherParentIds.add(link.parentId)
      }
    }
    if (link.parentId === personId) childIds.add(link.childId)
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
