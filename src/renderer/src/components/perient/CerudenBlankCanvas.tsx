import type React from 'react'
import { useState } from 'react'
import { FolderKanban, LayoutGrid, Plus, Rocket, Sparkles, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useTranslate } from '@/i18n/use-translate'
import { useActiveWorktree } from '@/store/workspaces/selection/use-selected-worktree'
import { runWithCleanup } from '@/lib/run-with-cleanup'
import {
  createArtboard,
  createBlankCanvasBoard,
  generateVariationGrid,
  groupArtboardsIntoSection,
  removeArtboard,
  renameArtboard,
  setCompareArtboards,
  type CanvasArtboard,
  type CanvasBoardState,
  type CanvasExportFormat,
  type CanvasExportScale
} from '../../../../shared/perient'
import { exportBlankCanvasArtboard, promoteBlankCanvasToVite } from './ceruden-canvas-actions'
import { CerudenBlankCanvasCard } from './CerudenBlankCanvasCard'
import { CerudenBlankCanvasCompare } from './CerudenBlankCanvasCompare'
import './ceruden-studio-panels.css'

export type CerudenBlankCanvasProps = {
  initialTitle?: string
  onClose?: () => void
}

function createInitialBoard(title?: string): CanvasBoardState {
  const base = createBlankCanvasBoard(title || 'Ceruden Blank Canvas')
  return generateVariationGrid(base, {
    prompt: 'Ceruden Studio hero concepts',
    count: 4,
    sectionTitle: '4 Hero Directions'
  })
}

/** Interactive zero-folder Ceruden Blank Canvas board with artboards, sections, exports, and Vite promotion. */
export function CerudenBlankCanvas({
  initialTitle,
  onClose
}: CerudenBlankCanvasProps): React.JSX.Element {
  const t = useTranslate()
  const activeWorktree = useActiveWorktree()
  const [board, setBoard] = useState<CanvasBoardState>(() => createInitialBoard(initialTitle))
  const [prompt, setPrompt] = useState('')
  const [exportFormat, setExportFormat] = useState<CanvasExportFormat>('png')
  const [exportScale, setExportScale] = useState<CanvasExportScale>(2)
  const [promoting, setPromoting] = useState(false)

  const handleGenerateGrid = (ev: React.FormEvent): void => {
    ev.preventDefault()
    const clean = prompt.trim() || t('ceruden.studio.canvas.defaultPrompt', '4 hero directions')
    setBoard((prev) => generateVariationGrid(prev, { prompt: clean, count: 4 }))
    setPrompt('')
  }

  const handleToggleCompare = (id: string): void => {
    setBoard((prev) => {
      if (!prev.compareArtboardIds) {
        const peer = prev.artboards.find((item) => item.id !== id)
        return peer ? setCompareArtboards(prev, [id, peer.id]) : prev
      }
      if (prev.compareArtboardIds.includes(id)) {
        return setCompareArtboards(prev, null)
      }
      return setCompareArtboards(prev, [prev.compareArtboardIds[0], id])
    })
  }

  const handlePromote = async (): Promise<void> => {
    if (promoting || board.artboards.length === 0) {
      return
    }
    setPromoting(true)
    await runWithCleanup(
      async () => {
        await promoteBlankCanvasToVite(board, t, activeWorktree?.path)
      },
      () => {
        setPromoting(false)
      }
    )
  }

  const comparedPair = board.compareArtboardIds
    ? board.compareArtboardIds
        .map((id) => board.artboards.find((ab) => ab.id === id))
        .filter((item): item is CanvasArtboard => Boolean(item))
    : []

  return (
    <section
      className="ceruden-canvas-backdrop"
      aria-label={t('ceruden.studio.canvas.boardAria', 'Ceruden Blank Canvas ideation board')}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
        <div className="flex items-center gap-2">
          <LayoutGrid className="size-4 text-primary" />
          <span className="text-xs font-semibold text-foreground">
            {t('ceruden.studio.canvas.title', 'Ceruden Blank Canvas')}
          </span>
          <Badge variant="compactOutline">
            {t('ceruden.studio.canvas.artboardCount', '{{count}} artboards', {
              count: board.artboards.length
            })}
          </Badge>
          {board.sections.length > 0 ? (
            <Badge variant="compactMuted">
              {t('ceruden.studio.canvas.sectionCount', '{{count}} sections', {
                count: board.sections.length
              })}
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            className="perient-studio-segment"
            role="group"
            aria-label={t('ceruden.studio.canvas.exportScale', 'Export scale')}
          >
            {([1, 2, 3] as const).map((scale) => (
              <button
                key={scale}
                type="button"
                className="perient-studio-seg-btn"
                aria-pressed={exportScale === scale}
                onClick={() => setExportScale(scale)}
              >
                {`${scale}×`}
              </button>
            ))}
          </div>
          <div
            className="perient-studio-segment"
            role="group"
            aria-label={t('ceruden.studio.canvas.exportFormat', 'Export format')}
          >
            {(['png', 'pdf'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                className="perient-studio-seg-btn"
                aria-pressed={exportFormat === fmt}
                onClick={() => setExportFormat(fmt)}
              >
                {fmt.toUpperCase()}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() =>
              setBoard((prev) =>
                createArtboard(prev, {
                  title: t('ceruden.studio.canvas.newArtboardTitle', 'Artboard {{n}}', {
                    n: prev.artboards.length + 1
                  })
                })
              )
            }
          >
            <Plus />
            <span>{t('ceruden.studio.canvas.addArtboard', 'New artboard')}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={board.artboards.length < 2}
            onClick={() =>
              setBoard((prev) =>
                groupArtboardsIntoSection(prev, {
                  title: t('ceruden.studio.canvas.sectionGroupTitle', 'Section {{n}}', {
                    n: prev.sections.length + 1
                  }),
                  artboardIds: prev.artboards.slice(-2).map((item) => item.id)
                })
              )
            }
          >
            <FolderKanban />
            <span>{t('ceruden.studio.canvas.groupSection', 'Group section')}</span>
          </Button>
          <Button
            type="button"
            variant="default"
            size="xs"
            disabled={promoting || board.artboards.length === 0}
            onClick={() => void handlePromote()}
          >
            <Rocket />
            <span>{t('ceruden.studio.canvas.promoteVite', 'Promote to Vite Project')}</span>
          </Button>
          {onClose ? (
            <Button
              type="button"
              variant="ghost-muted"
              size="icon-xs"
              aria-label={t('ceruden.studio.canvas.close', 'Close Blank Canvas')}
              onClick={onClose}
            >
              <X />
            </Button>
          ) : null}
        </div>
      </header>

      <form
        onSubmit={handleGenerateGrid}
        className="flex items-center gap-2 border-b border-border bg-card px-3 py-2"
      >
        <input
          type="text"
          value={prompt}
          onChange={(ev) => setPrompt(ev.target.value)}
          placeholder={t(
            'ceruden.studio.canvas.promptPlaceholder',
            'Generate a 4-direction grid (e.g. "4 pricing hero directions")…'
          )}
          className="perient-studio-input flex-1"
        />
        <Button type="submit" variant="outline" size="xs">
          <Sparkles />
          <span>{t('ceruden.studio.canvas.generateGrid', 'Generate 4 directions')}</span>
        </Button>
      </form>

      <ScrollArea className="min-h-0 flex-1">
        <div className="ceruden-canvas-grid flex min-h-full flex-col gap-4 p-4">
          <CerudenBlankCanvasCompare
            pair={comparedPair}
            onClose={() => setBoard((prev) => setCompareArtboards(prev, null))}
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {board.artboards.map((artboard) => (
              <CerudenBlankCanvasCard
                key={artboard.id}
                artboard={artboard}
                selected={board.selectedArtboardId === artboard.id}
                compared={Boolean(board.compareArtboardIds?.includes(artboard.id))}
                exportFormat={exportFormat}
                exportScale={exportScale}
                onSelect={(id) => setBoard((prev) => ({ ...prev, selectedArtboardId: id }))}
                onRename={(id, title) => setBoard((prev) => renameArtboard(prev, id, title))}
                onToggleCompare={handleToggleCompare}
                onExport={(ab) => void exportBlankCanvasArtboard(ab, exportFormat, exportScale, t)}
                onDelete={(id) => setBoard((prev) => removeArtboard(prev, id))}
              />
            ))}
          </div>
        </div>
      </ScrollArea>
    </section>
  )
}
