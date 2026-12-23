import React, { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { UnsealedCredentialNotice } from '@/components/provider-accounts/UnsealedCredentialNotice'
import { useTranslate } from '@/i18n/use-translate'
import { cloudComputerSizeSummary } from '@/runtime/ephemeral-vm/cloud-computer-copy'
import { useCloudComputers } from '@/runtime/ephemeral-vm/use-cloud-computers'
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
import { CloudComputerListGroup } from './CloudComputerListGroup'
import { CloudComputerSetup } from './CloudComputerSetup'

const NEVER = 0

/** A machine per workspace, on the user's own Boat account. */
export function CloudComputerSection(): React.JSX.Element | null {
  const t = useTranslate()
  const { status, setStatus, refresh } = useCloudComputerStatus()
  const { list, loading, refresh: refreshList } = useCloudComputers()
  const confirm = useConfirmationDialog()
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
  const keySaved = (): void => {
    setReplacing(false)
    void refresh()
    void refreshList()
  }
  const removeKey = async (): Promise<void> => {
    const count = list?.computers.length ?? 0
    const confirmed =
      count === 0 ||
      (await confirm({
        title: t('cloudComputer.key.removeTitle', 'Remove your Boat key?'),
        description: t(
          'cloudComputer.key.removeDescription',
          '{{count}} cloud computers stay on Boat. Any that are on keep costing money, and Ceruden can’t put them to sleep or delete them without the key.',
          { count }
        ),
        confirmLabel: t('cloudComputer.key.remove', 'Remove'),
        confirmVariant: 'destructive'
      }))
    if (confirmed) {
      await run(() => window.api.cloudComputer.clearKey())
      await refreshList()
    }
  }
  const { minimumPlan } = CLOUD_COMPUTER_SPECS[status.size]
  const sizeLabels: Record<CloudComputerSize, string> = {
    small: t('cloudComputer.size.small', 'Small'),
    default: t('cloudComputer.size.default', 'Medium'),
    large: t('cloudComputer.size.large', 'Large'),
    xlarge: t('cloudComputer.size.xlarge', 'Extra large')
  }
  return (
    <div data-settings-section="cloud-computers" className="scroll-mt-8 space-y-6">
      <SettingsGroup
        title={t('cloudComputer.section.title', 'Cloud computers')}
        description={t(
          'cloudComputer.section.about',
          'Give a workspace its own computer in the cloud. Agents keep working there when your laptop is closed.'
        )}
      >
        {status.key === 'none' ? (
          <CloudComputerSetup onSaved={keySaved} />
        ) : (
          <>
            {status.keyProtection === 'plaintext' ? (
              <div data-settings-row="" className="py-3">
                <UnsealedCredentialNotice
                  protection={status.keyProtection}
                  credentialName={t('cloudComputer.key.credentialName', 'Your Boat key')}
                />
              </div>
            ) : null}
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
                  : t(
                      'cloudComputer.key.unreadable',
                      'Your saved key can’t be read on this computer. Paste it again.'
                    )
              }
              control={
                saved && !replacing ? (
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => setReplacing(true)}>
                      {t('cloudComputer.key.change', 'Change')}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => void removeKey()}>
                      {t('cloudComputer.key.remove', 'Remove')}
                    </Button>
                  </div>
                ) : (
                  <CloudComputerKeyForm
                    replacing={saved}
                    onSaved={keySaved}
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
                  options={CLOUD_COMPUTER_SIZES.map((value) => ({
                    value,
                    label: sizeLabels[value]
                  }))}
                />
              }
            />
            <SettingsRow
              label={t('cloudComputer.stop.label', 'Sleep after')}
              description={t(
                'cloudComputer.stop.about',
                'A safety net for your bill, counted from when it starts, even if an agent is working. Opening the workspace wakes it. Boat keeps a sleeping computer’s files for at least 14 days, so push work you want to keep. On Boat’s trial it’s always 2 hours.'
              )}
              control={
                <SettingsSegmentedControl
                  ariaLabel={t('cloudComputer.stop.label', 'Sleep after')}
                  value={status.stopAfterHours ?? NEVER}
                  onChange={(hours) =>
                    setPreferences({
                      stopAfterHours:
                        CLOUD_COMPUTER_STOP_HOURS.find((value) => value === hours) ?? null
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
          </>
        )}
      </SettingsGroup>
      {list && (saved || list.computers.length > 0) ? (
        <CloudComputerListGroup list={list} loading={loading} refresh={refreshList} />
      ) : null}
    </div>
  )
}
