export type CanvasViewportPreset = 'desktop' | 'tablet' | 'mobile' | 'custom'

export type CanvasSectionTone = 'accent' | 'muted' | 'primary' | 'secondary'

export type CanvasArtboard = {
  id: string
  title: string
  sectionId: string | null
  x: number
  y: number
  width: number
  height: number
  html: string
  css: string
  notes?: string
  viewportPreset: CanvasViewportPreset
  variantTag?: string
  createdAt: number
  updatedAt: number
}

export type CanvasSection = {
  id: string
  title: string
  x: number
  y: number
  width: number
  height: number
  artboardIds: string[]
  tone: CanvasSectionTone
}

export type CanvasBoardState = {
  id: string
  title: string
  zoom: number
  panX: number
  panY: number
  selectedArtboardId: string | null
  compareArtboardIds: [string, string] | null
  sections: CanvasSection[]
  artboards: CanvasArtboard[]
  createdAt: number
  updatedAt: number
}

export type CanvasExportScale = 1 | 2 | 3
export type CanvasExportFormat = 'png' | 'pdf'

export type CanvasExportDescriptor = {
  fileName: string
  format: CanvasExportFormat
  scale: CanvasExportScale
  widthPx: number
  heightPx: number
  artboardId: string
  title: string
  standaloneHtml: string
}

export type ViteProjectFile = {
  path: string
  content: string
}

export type ViteProjectScaffold = {
  projectName: string
  slug: string
  entryArtboardId: string
  files: ViteProjectFile[]
}
