import React, { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import type {
  CerudenCloudAccountSummary,
  CerudenCloudBillingPack
} from '../../../../../../shared/cloud-computer/cloud-computer'
import { SettingsRow } from '../../form-controls/SettingsFormControls'

function formatDollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

/** Displays Ceruden Cloud signed-in handle, live credit balance, and 1-click Stripe billing actions. */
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

  const openCheckout = async (pack: CerudenCloudBillingPack): Promise<void> => {
    setBusy(pack)
    try {
      const result = await window.api.cloudComputer.createCheckout({ pack })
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

  const openPortal = async (): Promise<void> => {
    setBusy('portal')
    try {
      const result = await window.api.cloudComputer.createBillingPortal()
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

  const planLabel =
    account?.plan === 'team'
      ? t('cloudComputer.managed.planTeam', 'Team')
      : account?.plan === 'pro'
        ? t('cloudComputer.managed.planPro', 'Pro')
        : t('cloudComputer.managed.planFree', 'Free')

  const description = account
    ? t(
        'cloudComputer.managed.accountSummary',
        'Signed in as @{{handle}} · {{plan}} plan · {{balance}} credits remaining · {{active}}/{{limit}} active.',
        {
          handle: account.handle,
          plan: planLabel,
          balance: formatDollars(account.balanceCents),
          active: account.activeSandboxes,
          limit: account.maxConcurrentSandboxes
        }
      )
    : t(
        'cloudComputer.managed.sessionFallback',
        'Signed in to Ceruden Cloud (session ending in {{hint}}).',
        { hint: keyHint ?? '' }
      )

  return (
    <SettingsRow
      alignTop
      label={t('cloudComputer.managed.accountLabel', 'Ceruden Cloud account')}
      description={description}
      control={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {account?.billingEnabled !== false ? (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={busy !== null}
                onClick={() => void openCheckout('credits_10')}
              >
                {t('cloudComputer.managed.addCredits', 'Add $10 credits')}
                <ExternalLink />
              </Button>
              {account?.plan === 'free' ? (
                <Button
                  size="sm"
                  disabled={busy !== null}
                  onClick={() => void openCheckout('pro_monthly')}
                >
                  {t('cloudComputer.managed.upgradePro', 'Upgrade to Pro')}
                  <ExternalLink />
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy !== null}
                  onClick={() => void openPortal()}
                >
                  {t('cloudComputer.managed.manageBilling', 'Manage billing')}
                  <ExternalLink />
                </Button>
              )}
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
