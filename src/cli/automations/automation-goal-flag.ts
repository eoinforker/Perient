// --goal, --max-checks and --goal-met: a bot automation that keeps going until what it names is true.
import {
  GOAL_DEFAULT_CHECKS,
  GOAL_MAX_CHECKS,
  GOAL_TEXT_MAX_LENGTH,
  type AutomationGoalInput,
  type AutomationGoalPatch
} from '../../shared/automations/automation-goal'
import { getOptionalStringFlagAllowingEmpty } from '../arguments/flags'
import { getOptionalPositiveIntegerValueFlag } from '../orchestration/numeric-flags'
import type { Automation } from '../../shared/automations/automation-definition'
import { terminalSafeLine } from '../../shared/terminal/output/terminal-safe-text'
import { RuntimeClientError } from '../runtime/connection/types'

type Flags = Map<string, string | boolean>

function goalText(flags: Flags, name: 'goal' | 'goal-met'): string | undefined {
  const text = getOptionalStringFlagAllowingEmpty(flags, name)?.trim()
  if (text === undefined) {
    return undefined
  }
  if (!text || text.length > GOAL_TEXT_MAX_LENGTH) {
    throw new RuntimeClientError(
      'invalid_argument',
      `--${name} takes 1 to ${GOAL_TEXT_MAX_LENGTH} characters`
    )
  }
  return text
}

function maxChecks(flags: Flags): number | undefined {
  const checks = getOptionalPositiveIntegerValueFlag(flags, 'max-checks')
  if (checks !== undefined && checks > GOAL_MAX_CHECKS) {
    throw new RuntimeClientError('invalid_argument', `--max-checks is at most ${GOAL_MAX_CHECKS}`)
  }
  return checks
}

export function getGoalFlags(flags: Flags): AutomationGoalInput | undefined {
  const outcome = goalText(flags, 'goal')
  const checks = maxChecks(flags)
  if (outcome === undefined) {
    if (checks !== undefined) {
      throw new RuntimeClientError('invalid_argument', '--max-checks needs --goal')
    }
    return undefined
  }
  if (!flags.has('bot') || flags.has('once')) {
    throw new RuntimeClientError('invalid_argument', '--goal needs --bot, and no --once')
  }
  return { outcome, maxChecks: checks ?? GOAL_DEFAULT_CHECKS }
}

export function getGoalEditFlags(flags: Flags): AutomationGoalPatch | undefined {
  const outcome = goalText(flags, 'goal')
  const met = goalText(flags, 'goal-met')
  const checks = maxChecks(flags)
  if (outcome === undefined && met === undefined && checks === undefined) {
    return undefined
  }
  return {
    ...(outcome !== undefined ? { outcome } : {}),
    ...(checks !== undefined ? { maxChecks: checks } : {}),
    ...(met !== undefined ? { met } : {})
  }
}

export function formatGoal({ goal }: Pick<Automation, 'goal'>): string[] {
  if (!goal) {
    return []
  }
  const outcome = terminalSafeLine(goal.outcome)
  return goal.met
    ? [`goal met: ${outcome}`, `proof: ${terminalSafeLine(goal.met.proof)}`]
    : [`goal: ${outcome} (stops after ${goal.maxChecks} checks)`]
}
