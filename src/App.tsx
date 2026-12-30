import type { JSX } from 'react'
import sampleFamily from '../sample-data/sample-family.json'
import { validateFamilyInput, type FamilyValidationResult } from './data/loader.ts'
import { FamilyGraph } from './components/FamilyGraph/FamilyGraph.tsx'
import './App.css'

const sampleResult: FamilyValidationResult = validateFamilyInput(sampleFamily)
const sampleSummary: string = sampleResult.success
  ? `${sampleResult.data.meta.title}: ${Object.keys(sampleResult.data.people).length} people validated.`
  : `Sample data validation failed: ${sampleResult.errors.map((issue) => `${issue.path}: ${issue.message}`).join('; ')}`

function App(): JSX.Element {
  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>Chronicler</h1>
        <p
          aria-live="polite"
          className={sampleResult.success ? undefined : 'app-header__status--error'}
          role={sampleResult.success ? undefined : 'alert'}
        >
          {sampleSummary}
        </p>
      </header>
      {sampleResult.success && <FamilyGraph data={sampleResult.data} />}
    </main>
  )
}

export default App
