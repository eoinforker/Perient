import { useCallback } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { cloudComputerDetail, cloudComputerName } from '@/runtime/ephemeral-vm/cloud-computer-copy'
import { useCloudComputerStatus } from '@/runtime/ephemeral-vm/use-cloud-computer-status'
import {
  CLOUD_COMPUTER_RECIPE_ID,
  isCloudComputerRecipe
} from '../../../../../shared/cloud-computer/cloud-computer'
import {
  getEphemeralVmLabel,
  getRecipeDetail,
  type EphemeralVmRecipeOption
} from './run-target-options'

/** The built-in cloud computer in the run-target picker: its text, and what choosing it does. */
export function useCloudComputerChoice(args: {
  recipes: readonly EphemeralVmRecipeOption[]
  selectedRecipe: EphemeralVmRecipeOption | null
  onSelectRecipe: (recipeId: string) => void
  onAddKey: () => void
}): { detail: string; select: () => void; recipeField: { label: string; detail: string } | null } {
  const { recipes, selectedRecipe, onSelectRecipe, onAddKey } = args
  const t = useTranslate()
  const { status } = useCloudComputerStatus(recipes.some(isCloudComputerRecipe))
  const select = useCallback((): void => {
    // An unread status still selects; creating reports what's missing.
    if (!status || status.key === 'saved') {
      onSelectRecipe(CLOUD_COMPUTER_RECIPE_ID)
      return
    }
    onAddKey()
  }, [onAddKey, onSelectRecipe, status])
  const detail = cloudComputerDetail(t, status)
  const recipeField = !selectedRecipe
    ? null
    : isCloudComputerRecipe(selectedRecipe)
      ? { label: cloudComputerName(t), detail }
      : {
          label: `${getEphemeralVmLabel(t)} / ${selectedRecipe.name}`,
          detail: getRecipeDetail(selectedRecipe, t)
        }
  return { detail, select, recipeField }
}
