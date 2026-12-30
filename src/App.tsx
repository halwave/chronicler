import { useState, type JSX } from 'react'
import { Background, Controls, ReactFlow, type Node } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import sampleFamily from '../sample-data/sample-family.json'
import { validateFamilyInput, type FamilyValidationResult } from './data/loader.ts'
import './App.css'

const nodes: Node[] = [
  {
    id: 'canvas-ready',
    position: { x: 0, y: 0 },
    data: { label: 'Interactive graph canvas ready' },
    type: 'input',
  },
]

function App(): JSX.Element {
  const [sampleResult] = useState<FamilyValidationResult>(() =>
    validateFamilyInput(sampleFamily),
  )
  const sampleSummary: string = sampleResult.success
    ? `${sampleResult.data.meta.title}: ${Object.keys(sampleResult.data.people).length} people validated.`
    : `Sample data validation failed: ${sampleResult.errors.map((issue) => `${issue.path}: ${issue.message}`).join('; ')}`

  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>Chronicler</h1>
        <p aria-live="polite">{sampleSummary}</p>
      </header>
      <section aria-label="Graph preview" className="graph-preview">
        <ReactFlow nodes={nodes} edges={[]} fitView>
          <Background />
          <Controls />
        </ReactFlow>
      </section>
    </main>
  )
}

export default App
