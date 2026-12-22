import { RadioGroup } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import { onboardingTasks, type OnboardingHelper } from './onboarding-first-tasks'
import { OnboardingOptionRadio } from './OnboardingOptionRow'

export function OnboardingTaskStep({
  helper,
  hasProject,
  task,
  onTaskChange
}: {
  helper: OnboardingHelper
  hasProject: boolean
  task: string
  onTaskChange: (task: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const suggestions = onboardingTasks(helper, hasProject)
  return (
    <div className="space-y-4">
      <RadioGroup
        value={suggestions.includes(task) ? task : ''}
        onValueChange={onTaskChange}
        aria-label={t('components.onboarding.task.label', 'First task')}
      >
        {suggestions.map((suggestion) => (
          <OnboardingOptionRadio key={suggestion} value={suggestion} title={suggestion} />
        ))}
      </RadioGroup>
      <Textarea
        value={suggestions.includes(task) ? '' : task}
        aria-label={t('components.onboarding.task.own', 'Or write your own')}
        placeholder={t('components.onboarding.task.own', 'Or write your own')}
        className="min-h-20 resize-none"
        onChange={(event) => onTaskChange(event.target.value)}
      />
    </div>
  )
}
