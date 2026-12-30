import { useState } from 'react'
import { Background, Controls, ReactFlow, type Node } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import sampleFamily from '../sample-data/sample-family.json'
import './App.css'
import { validateFamilyData } from './schema/family.ts'

const nodes: Node[] = [
  {
    id: 'phase-0',
    position: { x: 0, y: 0 },
    data: { label: 'Interactive graph canvas ready' },
    type: 'input',
  },
]

function App() {
  const [sampleResult] = useState(() => validateFamilyData(sampleFamily))
  const sampleSummary = sampleResult.success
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
