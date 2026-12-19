import { toast } from 'sonner'
import type { Translate } from '@/i18n/use-translate'
import {
  buildCanvasExportDescriptor,
  promoteCanvasToViteProject,
  type CanvasArtboard,
  type CanvasBoardState,
  type CanvasExportFormat,
  type CanvasExportScale
} from '../../../../shared/perient'
import { getCerudenCanvasApi } from './ceruden-bridge-api'
import { copyStudioText } from './studio-screenshot'

/** Export an artboard at 1x/2x/3x PNG or PDF via preload bridge with safe HTML copy fallback. */
export async function exportBlankCanvasArtboard(
  artboard: CanvasArtboard,
  format: CanvasExportFormat,
  scale: CanvasExportScale,
  t: Translate
): Promise<void> {
  const desc = buildCanvasExportDescriptor(artboard, format, scale)
  const canvasApi = getCerudenCanvasApi()
  if (canvasApi?.exportArtboard) {
    const res = await canvasApi.exportArtboard({
      fileName: desc.fileName,
      format: desc.format,
      scale: desc.scale,
      widthPx: desc.widthPx,
      heightPx: desc.heightPx,
      standaloneHtml: desc.standaloneHtml
    })
    if (res.saved) {
      toast.success(
        t('ceruden.studio.canvas.exported', 'Exported {{file}}', { file: desc.fileName }),
        res.filePath ? { description: res.filePath } : undefined
      )
      return
    }
  }
  await copyStudioText(desc.standaloneHtml)
  toast.success(
    t('ceruden.studio.canvas.exportCopied', 'Prepared {{file}} ({{w}}×{{h}}px) — HTML copied', {
      file: desc.fileName,
      w: desc.widthPx,
      h: desc.heightPx
    })
  )
}

/** Promote a Blank Canvas board into a runnable standalone Vite + Tailwind project. */
export async function promoteBlankCanvasToVite(
  board: CanvasBoardState,
  t: Translate,
  targetDir?: string
): Promise<void> {
  const scaffold = promoteCanvasToViteProject(board, { projectName: board.title })
  const entry =
    board.artboards.find((ab) => ab.id === scaffold.entryArtboardId) ?? board.artboards[0]
  const canvasApi = getCerudenCanvasApi()
  if (canvasApi?.promoteToVite && targetDir && entry) {
    const res = await canvasApi.promoteToVite({
      targetDir,
      projectName: scaffold.slug,
      html: entry.html,
      css: entry.css
    })
    if (res.projectDir) {
      toast.success(t('ceruden.studio.canvas.promoted', 'Promoted to Vite project'), {
        description: res.projectDir
      })
      return
    }
  }
  const manifest = scaffold.files.map((file) => `- ${file.path}`).join('\n')
  await copyStudioText(`# ${scaffold.projectName} (${scaffold.slug})\n\n${manifest}`)
  toast.success(
    t(
      'ceruden.studio.canvas.promoteScaffoldReady',
      'Vite scaffold ready ({{count}} files copied)',
      {
        count: scaffold.files.length
      }
    )
  )
}
