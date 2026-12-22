import React, { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { cloudComputerSizeSummary } from '@/runtime/ephemeral-vm/cloud-computer-copy'
import { useCloudComputerStatus } from '@/runtime/ephemeral-vm/use-cloud-computer-status'
import {
  CLOUD_COMPUTER_SIZES,
  CLOUD_COMPUTER_SPECS,
  CLOUD_COMPUTER_STOP_HOURS,
  type CloudComputerPreferences,
  type CloudComputerSize,
  type CloudComputerStatus
} from '../../../../../../shared/cloud-computer/cloud-computer'
import { SettingsRow, SettingsSwitchRow } from '../../form-controls/SettingsFormControls'
import { SettingsSegmentedControl } from '../../form-controls/SettingsSegmentedControl'
import { SettingsGroup } from '../../section-layout/SettingsGroup'
import { CloudComputerKeyForm } from './CloudComputerKeyForm'

const NEVER = 0

/** A machine per workspace, on the user's own Boat account. */
export function CloudComputerSection(): React.JSX.Element | null {
  const t = useTranslate()
  const { status, setStatus, refresh } = useCloudComputerStatus()
  const [replacing, setReplacing] = useState(false)
  if (!status) {
    return null
  }
  const run = async (change: () => Promise<CloudComputerStatus>): Promise<void> => {
    try {
      setStatus(await change())
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error))
    }
  }
  const setPreferences = (change: Partial<CloudComputerPreferences>): void => {
    const { size, stopAfterHours, shareGitHubSignIn } = status
    const next = { size, stopAfterHours, shareGitHubSignIn, ...change }
    void run(() => window.api.cloudComputer.setPreferences(next))
  }
  const saved = status.key === 'saved'
  const { minimumPlan } = CLOUD_COMPUTER_SPECS[status.size]
  const sizeLabels: Record<CloudComputerSize, string> = {
    small: t('cloudComputer.size.small', 'Small'),
    default: t('cloudComputer.size.default', 'Medium'),
    large: t('cloudComputer.size.large', 'Large'),
    xlarge: t('cloudComputer.size.xlarge', 'Extra large')
  }
  return (
    <div data-settings-section="cloud-computers" className="scroll-mt-8">
      <SettingsGroup
        title={t('cloudComputer.section.title', 'Cloud computers')}
        description={t(
          'cloudComputer.section.description',
          'Give a workspace its own machine. It keeps working when your laptop is closed, and sleeping costs nothing.'
        )}
      >
        <SettingsRow
          alignTop={!saved || replacing}
          label={t('cloudComputer.key.label', 'Boat key')}
          description={
            saved
              ? t(
                  'cloudComputer.key.savedDescription',
                  'Saved on this computer, ending in {{hint}}. Boat bills you directly.',
                  { hint: status.keyHint ?? '' }
                )
              : status.key === 'unreadable'
                ? t(
                    'cloudComputer.key.unreadable',
                    'Your saved key can’t be read on this computer. Paste it again.'
                  )
                : t(
                    'cloudComputer.key.description',
                    'Computers run on your own Boat account, and Boat bills you directly. The key stays on this computer.'
                  )
          }
          control={
            saved && !replacing ? (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setReplacing(true)}>
                  {t('cloudComputer.key.change', 'Change')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void run(() => window.api.cloudComputer.clearKey())}
                >
                  {t('cloudComputer.key.remove', 'Remove')}
                </Button>
              </div>
            ) : (
              <CloudComputerKeyForm
                replacing={saved}
                onSaved={() => {
                  setReplacing(false)
                  void refresh()
                }}
                {...(saved ? { onCancel: () => setReplacing(false) } : {})}
              />
            )
          }
        />
        <SettingsRow
          label={t('cloudComputer.size.label', 'Size')}
          description={
            minimumPlan > 20
              ? t('cloudComputer.size.withPlan', '{{summary}}. Needs Boat’s ${{plan}} plan.', {
                  summary: cloudComputerSizeSummary(t, status.size),
                  plan: minimumPlan
                })
              : cloudComputerSizeSummary(t, status.size)
          }
          control={
            <SettingsSegmentedControl
              ariaLabel={t('cloudComputer.size.label', 'Size')}
              value={status.size}
              onChange={(size) => setPreferences({ size })}
              options={CLOUD_COMPUTER_SIZES.map((value) => ({ value, label: sizeLabels[value] }))}
            />
          }
        />
        <SettingsRow
          label={t('cloudComputer.stop.label', 'Sleep after')}
          description={t(
            'cloudComputer.stop.description',
            'A safety net for your bill. Files are kept, and opening the workspace wakes it. Boat’s free trial sleeps after 2 hours.'
          )}
          control={
            <SettingsSegmentedControl
              ariaLabel={t('cloudComputer.stop.label', 'Sleep after')}
              value={status.stopAfterHours ?? NEVER}
              onChange={(hours) =>
                setPreferences({
                  stopAfterHours: CLOUD_COMPUTER_STOP_HOURS.find((value) => value === hours) ?? null
                })
              }
              options={CLOUD_COMPUTER_STOP_HOURS.map((hours) => ({
                value: hours ?? NEVER,
                label:
                  hours === null
                    ? t('cloudComputer.stop.never', 'Never')
                    : t('cloudComputer.stop.hours', '{{hours}} hours', { hours })
              }))}
            />
          }
        />
        <SettingsSwitchRow
          label={t('cloudComputer.github.label', 'Sign in to GitHub')}
          description={t(
            'cloudComputer.github.description',
            'Copies your GitHub login from this computer to each new cloud computer, so agents there can pull and push. Off, you sign in on each one.'
          )}
          checked={status.shareGitHubSignIn}
          onChange={() => setPreferences({ shareGitHubSignIn: !status.shareGitHubSignIn })}
        />
      </SettingsGroup>
    </div>
  )
}
