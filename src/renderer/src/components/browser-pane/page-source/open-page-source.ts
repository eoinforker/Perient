import { toast } from 'sonner'
import { openDetectedFilePath } from '@/components/terminal-pane/links/files/terminal-file-open-routing'
import { getTerminalFileContext } from '@/components/terminal-pane/host-files/terminal-file-path-mapping'
import { translate } from '@/i18n/i18n'
import { joinWorktreePath } from '@/lib/editor/navigation/import-candidate-paths'
import { listRuntimeFiles } from '@/runtime/files/search/runtime-file-search-client'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'
import { useAppStore } from '@/store'
import {
  matchPageSourceFile,
  parsePageSource
} from '../../../../../shared/browser/element-grab/page-source-file'

/** Opens the file a page element came from, at its line. */
export async function openPageSource(worktreeId: string, source: string): Promise<void> {
  const place = parsePageSource(source)
  const root = useAppStore.getState().getKnownWorktreeById(worktreeId)?.path
  if (!place || !root) {
    return
  }
  const context = getTerminalFileContext(worktreeId, root)
  let filePath = place.absolute ? place.path : null
  if (!filePath) {
    const files = await listRuntimeFiles(context, {
      rootPath: root,
      nameFilter: place.path.split('/').at(-1)
    }).catch(() => [])
    const match = matchPageSourceFile(files, place.path)
    filePath = match && joinWorktreePath(root, match)
  }
  if (!filePath) {
    toast.info(
      translate('browser.pageSource.missing', "Couldn't find {{file}} in this workspace.", {
        file: place.path
      })
    )
    return
  }
  openDetectedFilePath(filePath, place.line, place.column, {
    worktreeId,
    worktreePath: root,
    runtimeEnvironmentId: runtimeTargetEnvironmentId(context.target),
    explicitDestination: 'editor'
  })
}
