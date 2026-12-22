import { useEffect, useEffectEvent, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { addAppKeyListener, removeAppKeyListener } from '@/lib/keyboard/app-keyboard-router'
import { isScreenSubmitShortcut } from '@/lib/keyboard/screen-submit-shortcut'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { OnboardingState } from '../../../../shared/onboarding/onboarding-state-types'
import { OnboardingFooter } from './OnboardingFooter'
import { OnboardingHelperStep } from './OnboardingHelperStep'
import { OnboardingLanguageLoading } from './OnboardingLanguageLoading'
import { OnboardingLanguageSwitcher } from './OnboardingLanguageSwitcher'
import { OnboardingProjectStep } from './OnboardingProjectStep'
import { OnboardingSkipConfirmationDialog } from './OnboardingSkipConfirmationDialog'
import { OnboardingStepper } from './OnboardingStepper'
import { OnboardingTaskStep } from './OnboardingTaskStep'
import { CerudenMark } from '../perient/PerientMark'
import { OnboardingPreview } from './OnboardingPreview'
import { onboardingStepCopy } from './onboarding-step-copy'
import { useOnboardingFlow } from './use-onboarding-flow'
import { useOnboardingLanguageOffer } from './use-onboarding-language-offer'

function focusOnMount(heading: HTMLHeadingElement | null): void {
  heading?.focus({ preventScroll: true })
}

/** First-run setup: a project, a first helper, and a real task for it to start on. */
export default function OnboardingFlow({
  onboarding,
  onOnboardingChange
}: {
  onboarding: OnboardingState
  onOnboardingChange: (state: OnboardingState) => void
}): React.JSX.Element {
  const t = useTranslate()
  const flow = useOnboardingFlow(onboarding, onOnboardingChange)
  const { step, waitingForSettings } = flow
  // Add Project and its confirmations open over setup, at the usual dialog layer.
  const dialogOpen = useAppStoreKey('activeModal', (modal) => modal !== 'none')
  const languageOffer = useOnboardingLanguageOffer(onboarding.lastCompletedStep)
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false)
  const [skipConfirmOpen, setSkipConfirmOpen] = useState(false)
  if (waitingForSettings && (skipConfirmOpen || languagePickerOpen)) {
    setSkipConfirmOpen(false)
    setLanguagePickerOpen(false)
  }
  const covered = dialogOpen || languagePickerOpen || skipConfirmOpen
  const copy = onboardingStepCopy(t, step.id, flow.botsEnabled)

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (covered || isImeOwnedKeyboardEvent(event)) {
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      if (flow.canNavigate() && !flow.starting) {
        setSkipConfirmOpen(true)
      }
    } else if (isScreenSubmitShortcut(event)) {
      event.preventDefault()
      void flow.next('keyboard')
    }
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent): void => onKeyDown(event)
    addAppKeyListener('keydown', listener)
    return () => removeAppKeyListener('keydown', listener)
  }, [])

  if (waitingForSettings) {
    return <OnboardingLanguageLoading />
  }

  return (
    <div
      className={cn(
        'fixed inset-0 flex bg-background text-foreground',
        dialogOpen ? 'z-40' : 'z-[100]'
      )}
      data-onboarding-overlay
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={t('auto.components.onboarding.OnboardingFlow.277ba45540', 'Ceruden onboarding')}
        data-onboarding-modal
        className="scrollbar-sleek flex min-w-0 flex-1 flex-col overflow-y-auto"
      >
        <div
          className="absolute inset-x-0 top-0 h-8"
          style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
        />
        <header className="flex shrink-0 items-center justify-between gap-3 px-10 pt-11">
          <CerudenMark className="size-6" />
          <OnboardingLanguageSwitcher
            offer={languageOffer}
            open={languagePickerOpen}
            onOpenChange={setLanguagePickerOpen}
          />
        </header>
        <div className="m-auto flex w-full max-w-xl shrink-0 flex-col gap-8 px-6 py-8">
          <div className="space-y-5">
            <OnboardingStepper
              stepIndex={flow.stepIndex}
              disabled={flow.starting}
              onJump={flow.goTo}
            />
            <div className="space-y-1.5">
              <h1
                key={step.id}
                ref={focusOnMount}
                tabIndex={-1}
                className="text-3xl font-semibold tracking-tight text-balance outline-none"
              >
                {copy.title}
              </h1>
              <p className="text-sm text-muted-foreground">{copy.subtitle}</p>
            </div>
          </div>
          <div
            key={step.id}
            className="animate-in duration-300 fade-in slide-in-from-bottom-2 motion-reduce:animate-none"
          >
            {step.id === 'project' ? (
              <OnboardingProjectStep
                project={flow.project.project}
                projects={flow.project.projects}
                adding={flow.project.adding}
                onPick={flow.project.pick}
                onOpenFolder={() => void flow.project.openFolder()}
                onAddOther={flow.project.addOther}
              />
            ) : step.id === 'helper' ? (
              <OnboardingHelperStep
                helper={flow.helper}
                botsEnabled={flow.botsEnabled}
                choice={flow.choice}
                asksFirst={flow.asksFirst}
                onHelperChange={flow.setHelper}
              />
            ) : (
              <OnboardingTaskStep
                helper={flow.helper}
                hasProject={flow.project.project !== null}
                task={flow.task}
                onTaskChange={flow.setTask}
              />
            )}
          </div>
          <OnboardingFooter
            busy={flow.starting || flow.project.adding}
            primary={
              step.id === 'project'
                ? null
                : {
                    label:
                      step.id === 'task'
                        ? t('components.onboarding.flow.actions.start', 'Start')
                        : t('components.onboarding.flow.actions.continue', 'Continue'),
                    disabled: !flow.canContinue,
                    onClick: () => void flow.next()
                  }
            }
            onBack={flow.stepIndex > 0 ? () => flow.goTo(flow.stepIndex - 1) : null}
            onSetUpLater={() => void flow.setUpLater()}
          />
        </div>
      </section>
      <OnboardingPreview
        step={step.id}
        helper={flow.helper}
        agent={flow.choice.agent}
        project={flow.project.project}
        task={flow.task}
      />
      <OnboardingSkipConfirmationDialog
        open={skipConfirmOpen}
        onOpenChange={setSkipConfirmOpen}
        onSkip={() => {
          setSkipConfirmOpen(false)
          void flow.dismiss('keyboard')
        }}
      />
    </div>
  )
}
