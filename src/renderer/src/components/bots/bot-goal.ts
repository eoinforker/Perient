// A bot's goal from the app: made with its first check started, or given more checks.
import { callBotRpc } from '@/lib/bot-hosts'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { Bot } from '../../../../shared/bot-types'
import type { Automation } from '../../../../shared/automations/automation-definition'
import {
  GOAL_DEFAULT_CHECKS,
  GOAL_MAX_CHECKS
} from '../../../../shared/automations/automation-goal'
import type { BotAutomationRow } from '../../../../shared/bots/bot-automation-rows'
import type { BotRowFact, BotRowState } from './BotPanelRow'

const NAME_LENGTH = 60

function goalName(outcome: string): string {
  const [line = outcome] = outcome.split('\n')
  return line.length > NAME_LENGTH ? `${line.slice(0, NAME_LENGTH - 1).trimEnd()}…` : line
}

export async function startBotGoal(
  bot: Bot,
  { outcome, schedule, maxChecks }: { outcome: string; schedule: string; maxChecks: number }
): Promise<void> {
  const { automation } = await callBotRpc<{ automation: Automation }>(bot, 'automation.create', {
    name: goalName(outcome),
    prompt: outcome,
    agentId: bot.agent,
    bot: { botId: bot.id, runsIn: 'new', resultsTo: 'chat' },
    workspaceMode: 'existing',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    rrule: schedule,
    dtstart: Date.now(),
    goal: { outcome, maxChecks }
  })
  if (!automation.goal) {
    // An older host drops the goal, which would leave a schedule with no end.
    await callBotRpc(bot, 'automation.delete', { id: automation.id })
    throw new Error(
      translate(
        'bots.goals.hostTooOld',
        'This computer’s Ceruden is too old for goals. Update it first.'
      )
    )
  }
  await callBotRpc(bot, 'automation.runNow', { id: automation.id })
}

export function moreGoalChecks(goal: NonNullable<BotAutomationRow['goal']>): number {
  return Math.min(GOAL_MAX_CHECKS, goal.max + GOAL_DEFAULT_CHECKS)
}

/** A goal that ended says how; an open one leaves the row its usual state. */
export function goalRowState(
  goal: BotAutomationRow['goal'],
  running: boolean,
  t: Translate
): BotRowState | null {
  if (!goal || running || goal.state === 'open') {
    return null
  }
  return goal.state === 'met'
    ? { kind: 'met', label: t('bots.goals.met', 'Done'), reason: goal.proof }
    : {
        kind: 'alert',
        label: t('bots.goals.spent', 'Not done after {{count}} checks', {
          count: goal.max,
          defaultValue_one: 'Not done after {{count}} check'
        })
      }
}

export function goalFacts(goal: BotAutomationRow['goal'], t: Translate): BotRowFact[] {
  return goal
    ? [
        { label: t('bots.goals.goal', 'Goal'), text: goal.outcome },
        {
          label: t('bots.goals.check', 'Check'),
          text: t('bots.goals.checkOf', '{{used}} of {{max}}', { used: goal.used, max: goal.max })
        }
      ]
    : []
}
