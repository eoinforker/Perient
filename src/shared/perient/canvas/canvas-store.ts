import type {
  CanvasArtboard,
  CanvasBoardState,
  CanvasSection,
  CanvasSectionTone,
  CanvasViewportPreset
} from './canvas-types'
import {
  buildVariationGridOnBoard,
  buildVariationMarkup,
  DEFAULT_ARTBOARD_CSS
} from './canvas-variations'

const MIN_ARTBOARD_WIDTH = 240
const MIN_ARTBOARD_HEIGHT = 180
const SECTION_PADDING = 36
const GRID_GAP_X = 48

const seq = { board: 0, artboard: 0, section: 0 }
const ID_PREFIX = { board: 'canvas', artboard: 'ab', section: 'sec' } as const

function nextId(kind: 'board' | 'artboard' | 'section'): string {
  seq[kind] += 1
  return `${ID_PREFIX[kind]}-${seq[kind]}`
}

function recomputeSectionBounds(
  sections: readonly CanvasSection[],
  artboards: readonly CanvasArtboard[]
): CanvasSection[] {
  const byId = new Map(artboards.map((ab) => [ab.id, ab]))
  return sections.map((section) => {
    const members = section.artboardIds
      .map((id) => byId.get(id))
      .filter((item): item is CanvasArtboard => Boolean(item))
    if (members.length === 0) {
      return { ...section, artboardIds: [] }
    }
    const minX = Math.min(...members.map((m) => m.x)) - SECTION_PADDING
    const minY = Math.min(...members.map((m) => m.y)) - SECTION_PADDING
    const maxX = Math.max(...members.map((m) => m.x + m.width)) + SECTION_PADDING
    const maxY = Math.max(...members.map((m) => m.y + m.height)) + SECTION_PADDING
    return {
      ...section,
      artboardIds: members.map((m) => m.id),
      x: minX,
      y: minY,
      width: Math.max(200, maxX - minX),
      height: Math.max(160, maxY - minY)
    }
  })
}

export function createBlankCanvasBoard(
  title = 'Untitled Ceruden Canvas',
  now = Date.now()
): CanvasBoardState {
  return {
    id: nextId('board'),
    title: title.trim() || 'Untitled Ceruden Canvas',
    zoom: 1,
    panX: 0,
    panY: 0,
    selectedArtboardId: null,
    compareArtboardIds: null,
    sections: [],
    artboards: [],
    createdAt: now,
    updatedAt: now
  }
}

export function createArtboard(
  board: CanvasBoardState,
  input: {
    title: string
    html?: string
    css?: string
    width?: number
    height?: number
    x?: number
    y?: number
    sectionId?: string | null
    viewportPreset?: CanvasViewportPreset
    variantTag?: string
    id?: string
    now?: number
  }
): CanvasBoardState {
  const now = input.now ?? Date.now()
  const width = Math.max(MIN_ARTBOARD_WIDTH, Math.round(input.width ?? 640))
  const height = Math.max(MIN_ARTBOARD_HEIGHT, Math.round(input.height ?? 420))
  const defaultX = board.artboards.reduce(
    (acc, ab) => Math.max(acc, ab.x + ab.width + GRID_GAP_X),
    40
  )
  const artboard: CanvasArtboard = {
    id: input.id?.trim() || nextId('artboard'),
    title: input.title.trim() || `Artboard ${board.artboards.length + 1}`,
    sectionId: input.sectionId ?? null,
    x: Math.round(input.x ?? defaultX),
    y: Math.round(input.y ?? 40),
    width,
    height,
    html: input.html ?? buildVariationMarkup(input.title, 'Draft Frame', 'minimal').html,
    css: input.css ?? DEFAULT_ARTBOARD_CSS,
    viewportPreset: input.viewportPreset ?? 'desktop',
    ...(input.variantTag ? { variantTag: input.variantTag } : {}),
    createdAt: now,
    updatedAt: now
  }
  const artboards = [...board.artboards, artboard]
  const sections = artboard.sectionId
    ? recomputeSectionBounds(
        board.sections.map((sec) =>
          sec.id === artboard.sectionId
            ? { ...sec, artboardIds: [...sec.artboardIds, artboard.id] }
            : sec
        ),
        artboards
      )
    : board.sections
  return { ...board, artboards, sections, selectedArtboardId: artboard.id, updatedAt: now }
}

export function renameArtboard(
  board: CanvasBoardState,
  artboardId: string,
  title: string,
  now = Date.now()
): CanvasBoardState {
  const clean = title.trim()
  if (!clean) {
    return board
  }
  return {
    ...board,
    artboards: board.artboards.map((ab) =>
      ab.id === artboardId ? { ...ab, title: clean, updatedAt: now } : ab
    ),
    updatedAt: now
  }
}

export function moveArtboard(
  board: CanvasBoardState,
  artboardId: string,
  x: number,
  y: number,
  now = Date.now()
): CanvasBoardState {
  const artboards = board.artboards.map((ab) =>
    ab.id === artboardId ? { ...ab, x: Math.round(x), y: Math.round(y), updatedAt: now } : ab
  )
  return {
    ...board,
    artboards,
    sections: recomputeSectionBounds(board.sections, artboards),
    updatedAt: now
  }
}

export function resizeArtboard(
  board: CanvasBoardState,
  artboardId: string,
  width: number,
  height: number,
  now = Date.now()
): CanvasBoardState {
  const safeW = Math.max(MIN_ARTBOARD_WIDTH, Math.round(width))
  const safeH = Math.max(MIN_ARTBOARD_HEIGHT, Math.round(height))
  const artboards = board.artboards.map((ab) =>
    ab.id === artboardId ? { ...ab, width: safeW, height: safeH, updatedAt: now } : ab
  )
  return {
    ...board,
    artboards,
    sections: recomputeSectionBounds(board.sections, artboards),
    updatedAt: now
  }
}

export function updateArtboardSource(
  board: CanvasBoardState,
  artboardId: string,
  patch: { html?: string; css?: string; notes?: string },
  now = Date.now()
): CanvasBoardState {
  return {
    ...board,
    artboards: board.artboards.map((ab) =>
      ab.id === artboardId
        ? {
            ...ab,
            html: patch.html ?? ab.html,
            css: patch.css ?? ab.css,
            notes: patch.notes ?? ab.notes,
            updatedAt: now
          }
        : ab
    ),
    updatedAt: now
  }
}

export function removeArtboard(
  board: CanvasBoardState,
  artboardId: string,
  now = Date.now()
): CanvasBoardState {
  const artboards = board.artboards.filter((ab) => ab.id !== artboardId)
  const sections = recomputeSectionBounds(
    board.sections.map((sec) => ({
      ...sec,
      artboardIds: sec.artboardIds.filter((id) => id !== artboardId)
    })),
    artboards
  ).filter((sec) => sec.artboardIds.length > 0)
  const compare = board.compareArtboardIds?.includes(artboardId) ? null : board.compareArtboardIds
  return {
    ...board,
    artboards,
    sections,
    selectedArtboardId:
      board.selectedArtboardId === artboardId
        ? (artboards[0]?.id ?? null)
        : board.selectedArtboardId,
    compareArtboardIds: compare,
    updatedAt: now
  }
}

export function groupArtboardsIntoSection(
  board: CanvasBoardState,
  input: {
    title: string
    artboardIds: readonly string[]
    tone?: CanvasSectionTone
    id?: string
    now?: number
  }
): CanvasBoardState {
  const now = input.now ?? Date.now()
  const validIds = input.artboardIds.filter((id) => board.artboards.some((ab) => ab.id === id))
  if (validIds.length === 0) {
    return board
  }
  const sectionId = input.id?.trim() || nextId('section')
  const section: CanvasSection = {
    id: sectionId,
    title: input.title.trim() || `Section ${board.sections.length + 1}`,
    x: 0,
    y: 0,
    width: 320,
    height: 240,
    artboardIds: validIds,
    tone: input.tone ?? 'accent'
  }
  const artboards = board.artboards.map((ab) =>
    validIds.includes(ab.id) ? { ...ab, sectionId, updatedAt: now } : ab
  )
  const existingCleaned = board.sections
    .map((sec) => ({ ...sec, artboardIds: sec.artboardIds.filter((id) => !validIds.includes(id)) }))
    .filter((sec) => sec.artboardIds.length > 0)
  return {
    ...board,
    artboards,
    sections: recomputeSectionBounds([...existingCleaned, section], artboards),
    updatedAt: now
  }
}

export function generateVariationGrid(
  board: CanvasBoardState,
  input: {
    prompt: string
    count?: number
    sectionTitle?: string
    baseWidth?: number
    baseHeight?: number
    now?: number
  }
): CanvasBoardState {
  return buildVariationGridOnBoard(board, input, {
    createArtboard,
    groupArtboardsIntoSection,
    nextArtboardId: () => nextId('artboard')
  })
}

export function setCompareArtboards(
  board: CanvasBoardState,
  pair: [string, string] | null
): CanvasBoardState {
  if (!pair) {
    return { ...board, compareArtboardIds: null }
  }
  const [a, b] = pair
  if (
    a === b ||
    !board.artboards.some((x) => x.id === a) ||
    !board.artboards.some((x) => x.id === b)
  ) {
    return board
  }
  return { ...board, compareArtboardIds: [a, b] }
}
