import type { FamilyData, Person } from '../family/schema.ts'

export interface PersonRelatives {
  parents: Person[]
  partners: Person[]
  children: Person[]
}

export function getPersonRelatives(
  data: FamilyData,
  personId: string,
): PersonRelatives {
  const parentIds = new Set<string>()
  const partnerIds = new Set<string>()
  const childIds = new Set<string>()

  for (const link of data.parentLinks) {
    if (link.childId === personId) parentIds.add(link.parentId)
    if (link.parentId === personId) childIds.add(link.childId)
  }

  for (const union of Object.values(data.unions)) {
    if (!union.partners.includes(personId)) continue
    for (const partnerId of union.partners) {
      if (partnerId !== personId) partnerIds.add(partnerId)
    }
  }

  return {
    parents: [...parentIds].map((id) => data.people[id]),
    partners: [...partnerIds].map((id) => data.people[id]),
    children: [...childIds].map((id) => data.people[id]),
  }
}
