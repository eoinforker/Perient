export type AgentSurface = 'chat' | 'terminal'

export type StepNumber = 1 | 2 | 3
export type StepId = 'project' | 'helper' | 'task'

export const STEPS: readonly {
  id: StepId
  stepNumber: StepNumber
  valueKind: 'repo' | 'agent' | 'task'
}[] = [
  { id: 'project', stepNumber: 1, valueKind: 'repo' },
  { id: 'helper', stepNumber: 2, valueKind: 'agent' },
  { id: 'task', stepNumber: 3, valueKind: 'task' }
]
