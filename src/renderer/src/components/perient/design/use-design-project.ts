import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { useActiveWorktree } from '@/store/workspaces/selection/use-selected-worktree'
import { buildDesignMarkup } from '../../../../../shared/perient/design/design-markup'
import type { DesignRecipe } from '../../../../../shared/perient/design/design-recipe'
import { getCerudenCanvasApi } from '../ceruden-bridge-api'
import { measureDesignLine } from './design-assets'

/** Writes the design into the open workspace as a small Vite project; absent where it cannot. */
export function useDesignProject(): ((recipe: DesignRecipe) => Promise<void>) | undefined {
  const t = useTranslate()
  const worktree = useActiveWorktree()
  const write = getCerudenCanvasApi()?.promoteToVite
  if (!write || !worktree) {
    return undefined
  }
  return async (recipe) => {
    const { html, css } = buildDesignMarkup(recipe, measureDesignLine)
    const { projectDir } = await write({
      targetDir: worktree.path,
      projectName: recipe.headline.trim().replace(/\s+/g, ' ') || 'design',
      html,
      css
    })
    toast.success(t('perient.design.projectMade', 'Project made'), { description: projectDir })
  }
}
