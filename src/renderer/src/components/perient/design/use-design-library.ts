import { useEffect, useRef, useState } from 'react'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import type { DesignRecipe } from '../../../../../shared/perient/design/design-recipe'
import {
  deleteDesign,
  listDesigns,
  OPEN_DESIGN_ID,
  saveDesign,
  type SavedDesign
} from './design-library'

const AUTOSAVE_DELAY_MS = 400

/** Saved designs, plus the board as it was left, so closing it loses nothing. */
export function useDesignLibrary(
  recipe: DesignRecipe,
  open: (recipe: DesignRecipe) => void,
  onFirstUse: () => void
): { saved: SavedDesign[]; save: () => void; remove: (id: string) => void } {
  const [saved, setSaved] = useState<SavedDesign[]>([])
  const [loaded, setLoaded] = useState(false)
  const startRef = useRef({ open, onFirstUse })

  useEffect(() => {
    let current = true
    void listDesigns()
      .catch((): SavedDesign[] => [])
      .then((designs) => {
        if (!current) {
          return
        }
        const last = designs.find(({ id }) => id === OPEN_DESIGN_ID)
        if (last) {
          startRef.current.open(last.recipe)
        } else {
          startRef.current.onFirstUse()
        }
        setSaved(
          designs
            .filter(({ id }) => id !== OPEN_DESIGN_ID)
            .toSorted((a, b) => b.savedAt - a.savedAt)
        )
        setLoaded(true)
      })
    return () => {
      current = false
    }
  }, [])

  useEffect(() => {
    if (!loaded) {
      return
    }
    const timer = setTimeout(() => {
      void saveDesign({ id: OPEN_DESIGN_ID, recipe, savedAt: Date.now() }).catch(() => {})
    }, AUTOSAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [loaded, recipe])

  return {
    saved,
    save: () => {
      const design = { id: createNonSecureContextUuid(), recipe, savedAt: Date.now() }
      setSaved([design, ...saved])
      void saveDesign(design)
    },
    remove: (id) => {
      setSaved(saved.filter((design) => design.id !== id))
      void deleteDesign(id)
    }
  }
}
