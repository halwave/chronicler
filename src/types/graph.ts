import type { Edge, Node } from '@xyflow/react'
import type { FamilyUnion, Person } from '../family/schema.ts'

export interface PersonNodeData extends Record<string, unknown> {
  person: Person
  avatarUrl: string | undefined
}

export interface UnionNodeData extends Record<string, unknown> {
  status: FamilyUnion['status']
}

export type PersonGraphNode = Node<PersonNodeData, 'person'>
export type UnionGraphNode = Node<UnionNodeData, 'union'>
export type FamilyGraphNode = PersonGraphNode | UnionGraphNode
export type FamilyGraphEdge = Edge<{
  relationship: 'parent' | 'union-partner'
}>

export interface FamilyGraph {
  nodes: FamilyGraphNode[]
  edges: FamilyGraphEdge[]
}
