import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { PageVersions } from '../../../../../shared/perient'

/** Flips through the versions an agent wrote for a part of the page, then keeps one. */
export function PageVersionsBar({
  versions,
  onShow,
  onKeep
}: {
  versions: readonly PageVersions[]
  onShow: (place: string, name: string) => void
  onKeep: (versions: PageVersions) => Promise<boolean>
}): React.JSX.Element | null {
  const t = useTranslate()
  const [sending, setSending] = useState(false)
  if (versions.length === 0) {
    return null
  }
  return (
    <div className="pointer-events-none absolute bottom-4 left-0 right-74 z-20 flex flex-col items-center gap-2 px-4">
      {versions.map((entry) => {
        const { place, names, shown } = entry
        const index = names.indexOf(shown)
        const step = (by: number): void =>
          onShow(place, names[(index + by + names.length) % names.length])
        return (
          <div
            key={place}
            role="group"
            aria-label={t('ceruden.studio.versions.barAria', 'Versions of {{place}}', { place })}
            className="pointer-events-auto flex max-w-full items-center gap-1 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-floating"
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault()
                step(event.key === 'ArrowLeft' ? -1 : 1)
              }
            }}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('ceruden.studio.versions.previous', 'Previous version')}
              onClick={() => step(-1)}
            >
              <ChevronLeft />
            </Button>
            <div aria-live="polite" className="min-w-32 px-1 text-center">
              <div className="truncate text-sm font-medium">{shown}</div>
              <div className="truncate text-2xs text-muted-foreground">
                {t('ceruden.studio.versions.position', '{{place}}, {{number}} of {{count}}', {
                  place,
                  number: index + 1,
                  count: names.length
                })}
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t('ceruden.studio.versions.next', 'Next version')}
              onClick={() => step(1)}
            >
              <ChevronRight />
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={sending}
              onClick={() => {
                setSending(true)
                void onKeep(entry).finally(() => setSending(false))
              }}
            >
              {t('ceruden.studio.versions.keep', 'Use this')}
            </Button>
          </div>
        )
      })}
    </div>
  )
}
