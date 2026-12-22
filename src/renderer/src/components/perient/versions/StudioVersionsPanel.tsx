import { useState } from 'react'
import { Layers } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import {
  formatMakeVersionsBrief,
  type SelectedElementSnapshot
} from '../../../../../shared/perient'

const COUNTS = [2, 3, 5]

/** Asks an agent for several takes on the picked element. */
export function StudioVersionsPanel({
  pageUrl,
  selected,
  onSend
}: {
  pageUrl: string
  selected: SelectedElementSnapshot | null
  onSend: (prompt: string) => Promise<boolean>
}): React.JSX.Element {
  const t = useTranslate()
  const [idea, setIdea] = useState('')
  const [count, setCount] = useState(3)
  const [sending, setSending] = useState(false)

  const make = async (): Promise<void> => {
    if (!selected) {
      return
    }
    setSending(true)
    const sent = await onSend(formatMakeVersionsBrief({ ...selected, pageUrl, count, idea }))
    setSending(false)
    if (sent) {
      setIdea('')
    }
  }

  return (
    <div className="flex flex-col gap-3 p-3">
      <p className="text-xs text-muted-foreground">
        {selected
          ? t(
              'ceruden.studio.versions.intro',
              'Your agent writes each version as real code. Flip through them on the page, then keep one.'
            )
          : t(
              'ceruden.studio.versions.pick',
              'Click a part of the page, then ask for a few versions of it.'
            )}
      </p>
      {selected ? (
        <>
          <div className="truncate rounded-md border border-border bg-muted/40 px-2 py-1.5 text-xs font-medium">
            {selected.label}
          </div>
          <Textarea
            value={idea}
            rows={3}
            aria-label={t('ceruden.studio.versions.idea', 'What should be different?')}
            placeholder={t('ceruden.studio.versions.idea', 'What should be different?')}
            onChange={(event) => setIdea(event.target.value)}
          />
          <div className="flex items-center justify-between gap-2">
            <div
              role="group"
              aria-label={t('ceruden.studio.versions.howMany', 'How many')}
              className="perient-studio-segment"
            >
              {COUNTS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className="perient-studio-seg-btn"
                  aria-pressed={option === count}
                  onClick={() => setCount(option)}
                >
                  {option}
                </button>
              ))}
            </div>
            <Button type="button" size="sm" disabled={sending} onClick={() => void make()}>
              <Layers />
              {t('ceruden.studio.versions.make', 'Make versions')}
            </Button>
          </div>
        </>
      ) : null}
    </div>
  )
}
