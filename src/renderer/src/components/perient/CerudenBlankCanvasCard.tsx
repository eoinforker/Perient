import type React from 'react'
import { useState } from 'react'
import { Columns2, Download, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import {
  buildStandaloneArtboardHtml,
  type CanvasArtboard,
  type CanvasExportFormat,
  type CanvasExportScale
} from '../../../../shared/perient'

export type CerudenBlankCanvasCardProps = {
  artboard: CanvasArtboard
  selected: boolean
  compared: boolean
  exportFormat: CanvasExportFormat
  exportScale: CanvasExportScale
  onSelect: (id: string) => void
  onRename: (id: string, title: string) => void
  onToggleCompare: (id: string) => void
  onExport: (artboard: CanvasArtboard) => void
  onDelete: (id: string) => void
}

/** Single live HTML/Tailwind artboard card rendered inside Ceruden Blank Canvas. */
export function CerudenBlankCanvasCard({
  artboard,
  selected,
  compared,
  exportFormat,
  exportScale,
  onSelect,
  onRename,
  onToggleCompare,
  onExport,
  onDelete
}: CerudenBlankCanvasCardProps): React.JSX.Element {
  const t = useTranslate()
  const [editingTitle, setEditingTitle] = useState(false)
  const [draftTitle, setDraftTitle] = useState(artboard.title)

  const commitTitle = (): void => {
    setEditingTitle(false)
    if (draftTitle.trim() && draftTitle.trim() !== artboard.title) {
      onRename(artboard.id, draftTitle.trim())
    } else {
      setDraftTitle(artboard.title)
    }
  }

  return (
    <div
      className="ceruden-canvas-artboard flex flex-col"
      data-selected={selected ? 'true' : 'false'}
      onClick={() => onSelect(artboard.id)}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-2.5 py-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          {editingTitle ? (
            <input
              type="text"
              value={draftTitle}
              onChange={(ev) => setDraftTitle(ev.target.value)}
              onBlur={commitTitle}
              onKeyDown={(ev) => {
                if (isImeOwnedKeyboardEvent(ev)) {
                  return
                }
                if (ev.key === 'Enter') {
                  commitTitle()
                } else if (ev.key === 'Escape') {
                  setDraftTitle(artboard.title)
                  setEditingTitle(false)
                }
              }}
              aria-label={t('ceruden.studio.canvas.renameAria', 'Rename artboard')}
              className="perient-studio-input"
            />
          ) : (
            <button
              type="button"
              className="truncate text-left text-xs font-semibold text-foreground hover:underline"
              onDoubleClick={() => {
                setDraftTitle(artboard.title)
                setEditingTitle(true)
              }}
            >
              {artboard.title}
            </button>
          )}
          {artboard.variantTag ? (
            <Badge variant="compactSubtle">{artboard.variantTag}</Badge>
          ) : null}
          <span className="shrink-0 font-mono text-3xs text-muted-foreground">
            {`${artboard.width}×${artboard.height}`}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant={compared ? 'default' : 'ghost-muted'}
            size="icon-xs"
            aria-label={t('ceruden.studio.canvas.compareToggle', 'Compare side-by-side')}
            onClick={(ev) => {
              ev.stopPropagation()
              onToggleCompare(artboard.id)
            }}
          >
            <Columns2 />
          </Button>
          <Button
            type="button"
            variant="ghost-muted"
            size="icon-xs"
            aria-label={t('ceruden.studio.canvas.exportArtboard', 'Export artboard')}
            title={`${exportFormat.toUpperCase()} @${exportScale}x`}
            onClick={(ev) => {
              ev.stopPropagation()
              onExport(artboard)
            }}
          >
            <Download />
          </Button>
          <Button
            type="button"
            variant="ghost-muted"
            size="icon-xs"
            aria-label={t('ceruden.studio.canvas.deleteArtboard', 'Remove artboard')}
            onClick={(ev) => {
              ev.stopPropagation()
              onDelete(artboard.id)
            }}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      <div className="bg-background p-2">
        <iframe
          title={artboard.title}
          sandbox=""
          srcDoc={buildStandaloneArtboardHtml(artboard)}
          className="h-56 w-full rounded-md border border-border bg-background"
        />
      </div>
    </div>
  )
}
