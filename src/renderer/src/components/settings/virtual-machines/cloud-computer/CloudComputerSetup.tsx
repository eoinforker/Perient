import React from 'react'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { CloudComputerKeyForm } from './CloudComputerKeyForm'

const BOAT_KEYS_URL = 'https://boat.dev/dashboard?tab=api-keys'

function Step({
  number,
  title,
  children
}: {
  number: number
  title: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden
        className="grid size-5 shrink-0 place-items-center rounded-full border border-border text-2xs font-medium tabular-nums text-muted-foreground"
      >
        {number}
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm font-medium">{title}</p>
        {children}
      </div>
    </li>
  )
}

/** Shown until a key is saved: what it is, what it costs and the one thing to do. */
export function CloudComputerSetup({ onSaved }: { onSaved: () => void }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div data-settings-row="" className="space-y-4 py-4">
      <p className="text-xs text-muted-foreground">
        {t(
          'cloudComputer.setup.cost',
          'The computers come from Boat, a separate company, and Boat bills you directly. Plans start at $20 a month, which covers about 555 hours of a medium computer. New accounts get a 7-day trial with 25 hours. Boat asks for a card first.'
        )}
      </p>
      <ol className="space-y-4">
        <Step number={1} title={t('cloudComputer.setup.getTitle', 'Make a key on Boat')}>
          <p className="text-xs text-muted-foreground">
            {t(
              'cloudComputer.setup.getDescription',
              'Sign up, open API Keys and create one with the “ci” preset. It can only delete computers it started. Pick a long expiry, because keys last 30 days unless you change it. Boat shows the key once.'
            )}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => openAppHttpLink(BOAT_KEYS_URL, { destination: 'system' })}
          >
            {t('cloudComputer.setup.open', 'Open Boat')}
            <ExternalLink />
          </Button>
        </Step>
        <Step number={2} title={t('cloudComputer.setup.pasteTitle', 'Paste it here')}>
          <CloudComputerKeyForm replacing={false} onSaved={onSaved} />
          <p className="text-xs text-muted-foreground">
            {t(
              'cloudComputer.setup.pasteDescription',
              'Ceruden checks the key with Boat and keeps it on this computer. Nothing starts until you create a workspace.'
            )}
          </p>
        </Step>
      </ol>
    </div>
  )
}
