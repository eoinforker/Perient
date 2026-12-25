// A goal: a bot automation that keeps running until what it names is true, or its checks are used up.
import type { AutomationRun } from './history/automation-run'
import type { Automation } from './automation-definition'

export const GOAL_DEFAULT_CHECKS = 20
/** Kept under the retained run history, which is what the checks are counted from. */
export const GOAL_MAX_CHECKS = 50
export const GOAL_TEXT_MAX_LENGTH = 2000

export type AutomationGoal = {
  /** What must be true for it to be done. */
  outcome: string
  maxChecks: number
  /** Runs made before this don't count: set when it starts, and again when it is started over. */
  startedAt: number
  met?: { at: number; proof: string }
}

export type AutomationGoalInput = Pick<AutomationGoal, 'outcome' | 'maxChecks'>
export type AutomationGoalPatch = Partial<AutomationGoalInput> & { met?: string }

export type AutomationGoalProgress = { used: number; max: number; state: 'open' | 'met' | 'spent' }

type GoalRun = Pick<AutomationRun, 'createdAt' | 'status'>

/** A skipped run never started the bot, so it spends nothing; a failed one does, so a broken goal stops. */
export function goalChecksUsed(goal: AutomationGoal, runs: readonly GoalRun[]): number {
  return runs.filter((run) => run.createdAt >= goal.startedAt && !run.status.startsWith('skipped_'))
    .length
}

export function goalProgress(
  goal: AutomationGoal,
  runs: readonly GoalRun[]
): AutomationGoalProgress {
  const used = goalChecksUsed(goal, runs)
  return {
    used,
    max: goal.maxChecks,
    state: goal.met ? 'met' : used >= goal.maxChecks ? 'spent' : 'open'
  }
}

export function goalEnded(
  goal: AutomationGoal | undefined,
  runs: () => readonly GoalRun[]
): boolean {
  return goal !== undefined && goalProgress(goal, runs()).state !== 'open'
}

/** The saved goal after an edit; turning a met one back on, or naming another outcome, starts it over. */
export function goalAfterUpdate(
  current: Pick<Automation, 'goal' | 'enabled'>,
  updates: { goalPatch?: AutomationGoalPatch; enabled?: boolean },
  now: number
): AutomationGoal | undefined {
  const { goal } = current
  const { met, ...patch } = updates.goalPatch ?? {}
  if (!goal) {
    if (updates.goalPatch) {
      throw new Error('This automation has no goal. Make one with automations create --goal.')
    }
    return undefined
  }
  const next = { ...goal, ...patch }
  if (met !== undefined) {
    return { ...next, met: { at: now, proof: met } }
  }
  const startsOver =
    (patch.outcome !== undefined && patch.outcome !== goal.outcome) ||
    (goal.met !== undefined && updates.enabled === true)
  if (!startsOver) {
    return next
  }
  const { met: _met, ...open } = next
  return { ...open, startedAt: now }
}

export function assertAutomationGoal(automation: Pick<Automation, 'goal' | 'bot' | 'once'>): void {
  if (automation.goal && (!automation.bot || automation.once)) {
    throw new Error('A goal needs a bot that runs more than once.')
  }
}

/** What each check is told, after the automation's own instructions. */
export function goalRunPrompt(automation: Pick<Automation, 'id' | 'goal'>, check: number): string {
  const { goal, id } = automation
  if (!goal) {
    return ''
  }
  const last = check >= goal.maxChecks
  return [
    '',
    '',
    `[Ceruden goal · check ${Math.min(check, goal.maxChecks)} of ${goal.maxChecks}]`,
    `Done means: ${goal.outcome}`,
    `Keep the plan and what you learned in goals/${id}.md in your folder. Read it first; on the first check, write a short plan there.`,
    'Look at the real state of things before anything else (run it, open it, read the numbers). Never go by an earlier note alone.',
    `If it is done, run: ceru automations edit ${id} --goal-met "<what you saw that proves it>". That stops the goal. Then say so here with the proof.`,
    'If it is not done, take the next step that gets closest to it, update the file, and end with one or two lines: what changed and what is next.',
    'If only your owner can unblock it, ask them one clear question here and end the turn.',
    ...(last
      ? [
          'This is the last check. If it is not done by the end, say plainly what is left and why, and what you would try next.'
        ]
      : [])
  ].join('\n')
}
