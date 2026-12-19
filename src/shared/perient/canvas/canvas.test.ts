import { describe, expect, it } from 'vitest'
import {
  buildAllExportDescriptors,
  buildCanvasExportDescriptor,
  buildStandaloneArtboardHtml,
  promoteCanvasToViteProject
} from './canvas-export'
import {
  createArtboard,
  createBlankCanvasBoard,
  generateVariationGrid,
  groupArtboardsIntoSection,
  moveArtboard,
  removeArtboard,
  renameArtboard,
  resizeArtboard,
  setCompareArtboards,
  updateArtboardSource
} from './canvas-store'

describe('ceruden blank canvas engine', () => {
  it('supports zero-folder artboard CRUD, section bounding boxes, and comparison pairs', () => {
    let board = createBlankCanvasBoard('Landing Ideation', 1000)
    board = createArtboard(board, {
      id: 'ab-a',
      title: 'Hero V1',
      x: 50,
      y: 60,
      width: 600,
      height: 400
    })
    board = createArtboard(board, {
      id: 'ab-b',
      title: 'Hero V2',
      x: 700,
      y: 60,
      width: 600,
      height: 400
    })
    board = renameArtboard(board, 'ab-a', 'Hero Editorial')
    board = moveArtboard(board, 'ab-b', 720, 80)
    board = resizeArtboard(board, 'ab-b', 100, 100) // clamped to min 240x180
    board = updateArtboardSource(board, 'ab-a', {
      html: '<h1>Ceruden</h1>',
      css: 'h1 { margin: 0; }'
    })
    board = groupArtboardsIntoSection(board, {
      id: 'sec-hero',
      title: 'Hero Concepts',
      artboardIds: ['ab-a', 'ab-b']
    })
    board = setCompareArtboards(board, ['ab-a', 'ab-b'])

    expect(board.artboards).toHaveLength(2)
    expect(board.artboards[0].title).toBe('Hero Editorial')
    expect(board.artboards[1].width).toBe(240)
    expect(board.artboards[1].height).toBe(180)
    expect(board.sections).toHaveLength(1)
    expect(board.sections[0].width).toBeGreaterThan(600)
    expect(board.compareArtboardIds).toEqual(['ab-a', 'ab-b'])

    board = removeArtboard(board, 'ab-b')
    expect(board.artboards).toHaveLength(1)
    expect(board.compareArtboardIds).toBeNull()
  })

  it('generates a 4-hero variation grid, 1x/2x/3x PNG/PDF descriptors, and Vite project scaffold', () => {
    let board = createBlankCanvasBoard('Launch Sprint', 2000)
    board = generateVariationGrid(board, {
      prompt: '4 hero directions for Ceruden Studio',
      count: 4,
      baseWidth: 560,
      baseHeight: 360
    })

    expect(board.artboards).toHaveLength(4)
    expect(board.sections).toHaveLength(1)
    expect(board.sections[0].artboardIds).toHaveLength(4)

    const first = board.artboards[0]
    const htmlDoc = buildStandaloneArtboardHtml(first)
    expect(htmlDoc).toContain('<!doctype html>')
    expect(htmlDoc).toContain('4 hero directions for Ceruden Studio')

    const png2x = buildCanvasExportDescriptor(first, 'png', 2)
    expect(png2x.fileName).toMatch(/@2x\.png$/)
    expect(png2x.widthPx).toBe(1120)
    expect(png2x.heightPx).toBe(720)

    const pdf3x = buildCanvasExportDescriptor(first, 'pdf', 3)
    expect(pdf3x.fileName).toMatch(/@3x\.pdf$/)
    expect(pdf3x.widthPx).toBe(1680)
    expect(buildAllExportDescriptors(board, 'png', 1)).toHaveLength(4)

    const scaffold = promoteCanvasToViteProject(board, { projectName: 'Ceruden Hero Lab' })
    expect(scaffold.slug).toBe('ceruden-hero-lab')
    const filePaths = scaffold.files.map((file) => file.path)
    expect(filePaths).toEqual(
      expect.arrayContaining([
        'package.json',
        'vite.config.ts',
        'tsconfig.json',
        'index.html',
        'src/index.css',
        'src/main.tsx',
        'src/artboards.ts',
        'src/App.tsx'
      ])
    )
    const artboardsTs = scaffold.files.find((f) => f.path === 'src/artboards.ts')?.content ?? ''
    expect(artboardsTs).toContain('Editorial Split (1)')
  })
})
