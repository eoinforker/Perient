import React from 'react'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import {
  CLOUD_COMPUTER_PROVIDER_METADATA,
  type CloudComputerProvider
} from '../../../../../../shared/cloud-computer/cloud-computer'
import { CloudComputerKeyForm } from './CloudComputerKeyForm'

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

/** Shown until a key is saved for the selected provider: cost, setup step, and key input. */
export function CloudComputerSetup({
  provider,
  onSaved
}: {
  provider: CloudComputerProvider
  onSaved: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const meta = CLOUD_COMPUTER_PROVIDER_METADATA[provider]
  return (
    <div data-settings-row="" className="space-y-4 py-4">
      <p className="text-xs text-muted-foreground">{meta.costSummary}</p>
      <ol className="space-y-4">
        <Step number={1} title={meta.setupTitle}>
          <p className="text-xs text-muted-foreground">{meta.setupDescription}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => openAppHttpLink(meta.dashboardUrl, { destination: 'system' })}
          >
            {meta.dashboardButtonLabel}
            <ExternalLink />
          </Button>
        </Step>
        <Step number={2} title={t('cloudComputer.setup.pasteTitle', 'Paste it here')}>
          <CloudComputerKeyForm provider={provider} replacing={false} onSaved={onSaved} />
          <p className="text-xs text-muted-foreground">{meta.pasteDescription}</p>
        </Step>
      </ol>
    </div>
  )
}
