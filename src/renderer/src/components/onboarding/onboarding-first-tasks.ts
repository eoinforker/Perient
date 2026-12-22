import { translate } from '@/i18n/i18n'
import { botTemplate, type BotTemplate } from '../../../../shared/bots/bot-templates'
import type { AgentSurface } from './use-onboarding-flow-types'

export const ONBOARDING_BOT_IDS = [
  'bug-investigation',
  'pr-review',
  'design-review',
  'dependency-updates'
] as const

export type OnboardingBotId = (typeof ONBOARDING_BOT_IDS)[number]
export type OnboardingHelper = OnboardingBotId | AgentSurface

export function onboardingBotTemplate(helper: OnboardingHelper): BotTemplate | null {
  return helper === 'chat' || helper === 'terminal' ? null : botTemplate(helper)
}

function newProjectTasks(): string[] {
  return [
    translate(
      'components.onboarding.tasks.planWithMe',
      'Ask me what I want to build, then write a short plan.'
    ),
    translate(
      'components.onboarding.tasks.helloSite',
      'Build a one-page site that says hello, so I can see how this works.'
    ),
    translate('components.onboarding.tasks.smallGame', 'Make a small game I can play in a browser.')
  ]
}

function agentTasks(): string[] {
  return [
    translate(
      'components.onboarding.tasks.explain',
      'Explain what this project does and where I should start reading.'
    ),
    translate(
      'components.onboarding.tasks.fixTest',
      'Run the tests and fix the first thing that fails.'
    ),
    translate(
      'components.onboarding.tasks.improve',
      'Suggest three small improvements, then wait for me to pick one.'
    )
  ]
}

const BOT_TASKS: Record<OnboardingBotId, () => string[]> = {
  'bug-investigation': () => [
    translate(
      'components.onboarding.tasks.bugTests',
      'Run the tests and find out why anything fails.'
    ),
    translate(
      'components.onboarding.tasks.bugUsers',
      'Find a bug people would notice and show me how to reproduce it.'
    ),
    translate(
      'components.onboarding.tasks.bugHidden',
      'Find places where an error is swallowed and nobody would know.'
    )
  ],
  'pr-review': () => [
    translate(
      'components.onboarding.tasks.reviewRecent',
      'Review the last five commits and tell me what looks risky.'
    ),
    translate(
      'components.onboarding.tasks.reviewMine',
      'Review my uncommitted changes before I push them.'
    ),
    translate(
      'components.onboarding.tasks.reviewFragile',
      'Find the code most likely to break next, and say why.'
    )
  ],
  'design-review': () => [
    translate(
      'components.onboarding.tasks.designOff',
      'Look over the interface and list the three things that look most off.'
    ),
    translate(
      'components.onboarding.tasks.designContrast',
      'Find text that is hard to read and suggest better colors.'
    ),
    translate(
      'components.onboarding.tasks.designSpacing',
      'Find buttons and spacing that don’t match each other.'
    )
  ],
  'dependency-updates': () => [
    translate(
      'components.onboarding.tasks.depsProblems',
      'Check which packages have known security problems.'
    ),
    translate(
      'components.onboarding.tasks.depsSafe',
      'List the updates that are safe to take today.'
    ),
    translate('components.onboarding.tasks.depsUnused', 'Find packages we no longer use.')
  ]
}

export function onboardingTasks(helper: OnboardingHelper, hasProject: boolean): string[] {
  if (!hasProject) {
    return newProjectTasks()
  }
  return helper === 'chat' || helper === 'terminal' ? agentTasks() : BOT_TASKS[helper]()
}
