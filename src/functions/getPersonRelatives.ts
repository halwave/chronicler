import type { FamilyData, ParentLink, Person } from '../family/schema.ts'

type OtherParentKind = Exclude<ParentLink['kind'], 'biological'>

export interface OtherParent {
  person: Person
  kind: OtherParentKind
}

export interface PersonRelatives {
  biologicalParents: Person[]
  otherParents: OtherParent[]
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
  const otherParents = new Map<string, OtherParentKind>()
  const partnerIds = new Set<string>()
  const childIds = new Set<string>()

  for (const link of data.parentLinks) {
    if (link.childId === personId) {
      if (link.kind === 'biological') {
        biologicalParentIds.add(link.parentId)
      } else {
        otherParents.set(link.parentId, link.kind)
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
    otherParents: [...otherParents].map(([id, kind]) => ({
      person: data.people[id],
      kind,
    })),
    partners: peopleForIds(partnerIds, data.people),
    children: peopleForIds(childIds, data.people),
  }
}
