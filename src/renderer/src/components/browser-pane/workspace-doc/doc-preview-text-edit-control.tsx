import { TextCursorInput } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'

export type DocPreviewTextEditControl = {
  active: boolean
  disabled: boolean
  onToggle: () => void
}

export function DocPreviewTextEditButton({
  active,
  disabled,
  onToggle
}: DocPreviewTextEditControl): React.JSX.Element {
  const t = useTranslate()
  const label = t('browser.docTextEdit.toggle', 'Edit text')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* Why: wrap in a span so the tooltip still fires when disabled. */}
        <span className="inline-flex">
          <Button
            size="icon-xs"
            variant={active ? 'default' : 'muted-field-icon'}
            onClick={onToggle}
            disabled={disabled && !active}
            aria-label={label}
            aria-pressed={active}
          >
            <TextCursorInput className="size-3.5" />
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {active ? t('browser.docTextEdit.done', 'Done editing text (Esc)') : label}
      </TooltipContent>
    </Tooltip>
  )
}

/** Sits over the page until the first edit; it never takes a click from the text under it. */
export function DocPreviewTextEditHint(): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex justify-center">
      <p
        role="status"
        className="rounded-md border border-border bg-popover px-3 py-1.5 text-xs text-popover-foreground shadow-floating"
      >
        {t(
          'browser.docTextEdit.hint',
          'Click any text to change it. Enter saves to the file, Esc cancels.'
        )}
      </p>
    </div>
  )
}
