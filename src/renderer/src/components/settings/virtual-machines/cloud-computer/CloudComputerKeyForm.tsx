import React, { useId, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useTranslate } from '@/i18n/use-translate'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { ephemeralVmErrorText } from '@/runtime/ephemeral-vm/ephemeral-vm-error-copy'

const BOAT_KEYS_URL = 'https://docs.boat.dev/authentication'

async function saveBoatKey(key: string): Promise<string | null> {
  try {
    const result = await window.api.cloudComputer.saveKey({ key })
    return result.ok ? null : ephemeralVmErrorText(result)
  } catch (caught) {
    return caught instanceof Error ? caught.message : String(caught)
  }
}

export function CloudComputerKeyForm({
  replacing,
  onSaved,
  onCancel
}: {
  replacing: boolean
  onSaved: () => void
  onCancel?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const errorId = useId()
  const [key, setKey] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async (): Promise<void> => {
    const trimmed = key.trim()
    if (busy) {
      return
    }
    if (!trimmed) {
      setError(t('forms.required', 'This field is required.'))
      return
    }
    setBusy(true)
    setError(null)
    const failure = await saveBoatKey(trimmed)
    setBusy(false)
    if (failure !== null) {
      setError(failure)
      return
    }
    setKey('')
    onSaved()
  }

  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="password"
          autoComplete="off"
          spellCheck={false}
          aria-label={t('cloudComputer.key.label', 'Boat key')}
          placeholder={t('cloudComputer.key.placeholder', 'Paste your Boat key')}
          value={key}
          aria-invalid={error !== null}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            setError(null)
            setKey(event.target.value)
          }}
          className="h-8 min-w-0 flex-1 basis-48"
        />
        <Button type="submit" size="sm" disabled={busy}>
          {busy
            ? t('cloudComputer.key.checking', 'Checking…')
            : replacing
              ? t('cloudComputer.key.replace', 'Replace key')
              : t('cloudComputer.key.add', 'Add key')}
        </Button>
        {onCancel ? (
          <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
            {t('cloudComputer.key.cancel', 'Cancel')}
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => openAppHttpLink(BOAT_KEYS_URL, { destination: 'system' })}
          >
            {t('cloudComputer.key.get', 'Get a key')}
            <ExternalLink />
          </Button>
        )}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  )
}
