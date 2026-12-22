import { FolderOpen } from 'lucide-react'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { BotTemplateMascot } from '@/components/bots/templates/BotTemplateMascot'
import { useTranslate } from '@/i18n/use-translate'
import { getAgentLabel } from '@/lib/agent-catalog/agent-catalog'
import type { TuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent'
import { botTemplateWord } from '../../../../shared/bots/bot-template-text'
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  ONBOARDING_BOT_IDS,
  onboardingBotTemplate,
  type OnboardingHelper
} from './onboarding-first-tasks'
import type { StepId } from './use-onboarding-flow-types'

/** The chat being set up, filling in beside the choices as they are made. */
export function OnboardingPreview({
  step,
  helper,
  agent,
  project,
  task
}: {
  step: StepId
  helper: OnboardingHelper
  agent: TuiAgent | null
  project: Repo | null
  task: string
}): React.JSX.Element {
  const t = useTranslate()
  const template = onboardingBotTemplate(helper)
  return (
    <aside
      aria-hidden
      className="hidden w-2/5 max-w-2xl shrink-0 flex-col items-center justify-center gap-6 border-l border-border bg-sidebar p-10 lg:flex"
    >
      {step === 'project' ? (
        <div className="grid grid-cols-2 gap-4">
          {ONBOARDING_BOT_IDS.map((id) => {
            const bot = onboardingBotTemplate(id)
            return bot ? (
              <BotTemplateMascot key={id} template={bot} className="size-28 rounded-3xl" />
            ) : null
          })}
        </div>
      ) : (
        <>
          <div
            key={helper}
            className="flex animate-in flex-col items-center gap-4 duration-300 fade-in zoom-in-95 motion-reduce:animate-none"
          >
            {template ? (
              <BotTemplateMascot template={template} className="size-40 rounded-3xl" />
            ) : agent ? (
              <span className="grid size-40 place-items-center rounded-3xl border border-border bg-card">
                <AgentIcon agent={agent} size={64} />
              </span>
            ) : null}
            <span className="text-lg font-semibold">
              {template
                ? botTemplateWord(template, 'name', t)
                : agent
                  ? getAgentLabel(agent)
                  : null}
            </span>
          </div>
          {project ? (
            <span className="flex max-w-full items-center gap-1.5 text-sm text-muted-foreground">
              <FolderOpen className="size-4 shrink-0" />
              <span className="truncate">{project.displayName}</span>
            </span>
          ) : null}
          {step === 'task' && task.trim() ? (
            <p className="line-clamp-6 max-w-sm animate-in rounded-2xl border border-border bg-card px-4 py-2.5 text-sm break-words text-card-foreground duration-300 fade-in slide-in-from-bottom-2 motion-reduce:animate-none">
              {task}
            </p>
          ) : null}
        </>
      )}
    </aside>
  )
}
