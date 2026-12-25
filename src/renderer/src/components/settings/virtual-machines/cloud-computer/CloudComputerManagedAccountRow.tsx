import React, { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { getIntlLocale } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import type {
  CerudenCloudAccountSummary,
  CerudenCloudPlan,
  CloudComputerUrlResult
} from '../../../../../../shared/cloud-computer/cloud-computer'
import { SettingsRow } from '../../form-controls/SettingsFormControls'

async function openManagedBillingLink(
  request: () => Promise<CloudComputerUrlResult>,
  setBusy: (value: string | null) => void,
  busyKey: string
): Promise<void> {
  setBusy(busyKey)
  try {
    const result = await request()
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    openAppHttpLink(result.url, { destination: 'system' })
  } catch (error) {
    toast.error(error instanceof Error ? error.message : String(error))
  } finally {
    setBusy(null)
  }
}

/** Who is signed in to Ceruden Cloud, the hours left this month, and the way to pay. */
export function CloudComputerManagedAccountRow({
  account,
  keyHint,
  onSignOut
}: {
  account: CerudenCloudAccountSummary | null | undefined
  keyHint: string | null
  onSignOut: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [busy, setBusy] = useState<string | null>(null)

  const openCheckout = (plan: CerudenCloudPlan): void => {
    void openManagedBillingLink(
      () => window.api.cloudComputer.createCheckout({ plan }),
      setBusy,
      plan
    )
  }

  const openPortal = (): void => {
    void openManagedBillingLink(
      () => window.api.cloudComputer.createBillingPortal(),
      setBusy,
      'portal'
    )
  }

  const hours = (value: number): string =>
    value.toLocaleString(getIntlLocale(), { maximumFractionDigits: 1 })
  const description = !account
    ? t(
        'cloudComputer.managed.sessionFallback',
        'Signed in to Ceruden Cloud (session ending in {{hint}}).',
        { hint: keyHint ?? '' }
      )
    : account.plan
      ? t(
          'cloudComputer.managed.hoursSummary',
          'Signed in as @{{handle}}. {{left}} of {{included}} hours left until {{date}}, with {{on}} of {{maxOn}} computers on.',
          {
            handle: account.handle,
            left: hours(Math.max(0, account.includedHours - account.usedHours)),
            included: hours(account.includedHours),
            date: new Date(account.renewsAt ?? 0).toLocaleDateString(getIntlLocale(), {
              day: 'numeric',
              month: 'short'
            }),
            on: account.on,
            maxOn: account.maxOn
          }
        )
      : account.canSubscribe
        ? t(
            'cloudComputer.managed.pickPlan',
            'Signed in as @{{handle}}. Pick a plan to start a computer.',
            { handle: account.handle }
          )
        : t(
            'cloudComputer.managed.notOpenYet',
            'Signed in as @{{handle}}. Ceruden Cloud isn’t open to this account yet.',
            { handle: account.handle }
          )

  return (
    <SettingsRow
      alignTop
      label={t('cloudComputer.managed.accountLabel', 'Ceruden Cloud account')}
      description={description}
      control={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {account?.plan ? (
            <Button size="sm" variant="outline" disabled={busy !== null} onClick={openPortal}>
              {t('cloudComputer.managed.manageBilling', 'Manage billing')}
              <ExternalLink />
            </Button>
          ) : account?.canSubscribe ? (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={busy !== null}
                onClick={() => openCheckout('cloud')}
              >
                {t('cloudComputer.managed.chooseCloud', 'Cloud, $12 a month')}
                <ExternalLink />
              </Button>
              <Button size="sm" disabled={busy !== null} onClick={() => openCheckout('pro')}>
                {t('cloudComputer.managed.choosePro', 'Pro, $29 a month')}
                <ExternalLink />
              </Button>
            </>
          ) : null}
          <Button size="sm" variant="ghost" disabled={busy !== null} onClick={onSignOut}>
            {t('cloudComputer.managed.signOut', 'Sign out')}
          </Button>
        </div>
      }
    />
  )
}
