import type { Edge, Node } from '@xyflow/react'
import type { FamilyUnion, Person } from '../family/schema.ts'

export interface PersonNodeData extends Record<string, unknown> {
  personId: string
  person: Person
}

export interface UnionNodeData extends Record<string, unknown> {
  status: FamilyUnion['status']
  startDate: FamilyUnion['startDate']
  endDate: FamilyUnion['endDate']
}

export type PersonGraphNode = Node<PersonNodeData, 'person'>
export type UnionGraphNode = Node<UnionNodeData, 'union'>
export type FamilyGraphNode = PersonGraphNode | UnionGraphNode
export type GraphParentKind = 'biological' | 'other'
export type FamilyGraphEdgeData =
  | { relationship: 'parent'; parentKind: GraphParentKind }
  | { relationship: 'union-partner' }
export type FamilyGraphEdge = Edge<FamilyGraphEdgeData>

export interface FamilyGraph {
  nodes: FamilyGraphNode[]
  edges: FamilyGraphEdge[]
}
