import type React from 'react'
import { Columns2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { buildStandaloneArtboardHtml, type CanvasArtboard } from '../../../../shared/perient'

/** Side-by-side comparison strip for two Blank Canvas artboards. */
export function CerudenBlankCanvasCompare({
  pair,
  onClose
}: {
  pair: readonly CanvasArtboard[]
  onClose: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  if (pair.length !== 2) {
    return null
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <Columns2 className="size-3.5 text-primary" />
          <span>{t('ceruden.studio.canvas.compareTitle', 'Side-by-Side Comparison')}</span>
        </span>
        <Button type="button" variant="ghost-muted" size="xs" onClick={onClose}>
          <span>{t('ceruden.studio.canvas.exitCompare', 'Close compare')}</span>
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {pair.map((ab) => (
          <div key={ab.id} className="flex flex-col gap-1">
            <span className="text-2xs font-medium text-foreground">{ab.title}</span>
            <iframe
              title={t('ceruden.studio.canvas.compareNamed', 'Compare {{title}}', {
                title: ab.title
              })}
              sandbox=""
              srcDoc={buildStandaloneArtboardHtml(ab)}
              className="h-56 w-full rounded-md border border-border bg-background"
            />
          </div>
        ))}
      </div>
    </div>
  )
}
