export type CerudenStudioBridgeApi = {
  applySourcePatch?: (args: {
    workspacePath: string
    filePath: string
    line?: number
    search: string
    replace: string
    snapshotId?: string
  }) => Promise<{ applied: boolean; snapshotId: string; filePath: string; diffPreview: string }>
  undoSourcePatch?: (args: {
    workspacePath: string
    snapshotId: string
  }) => Promise<{ restored: boolean; filePath: string }>
  saveDesignRules?: (args: {
    workspacePath: string
    rulesMarkdown: string
  }) => Promise<{ path: string; bytesWritten: number }>
}

export type CerudenCanvasBridgeApi = {
  exportArtboard?: (args: {
    fileName: string
    format: 'png' | 'pdf'
    scale: 1 | 2 | 3
    widthPx: number
    heightPx: number
    standaloneHtml: string
  }) => Promise<{ saved: boolean; filePath?: string; message?: string }>
  promoteToVite?: (args: {
    targetDir: string
    projectName: string
    html: string
    css?: string
  }) => Promise<{ projectDir: string; filesWritten: readonly string[] }>
}

type ExtendedPerientWindowApi = {
  perient?: {
    studio?: CerudenStudioBridgeApi
    canvas?: CerudenCanvasBridgeApi
  }
}

export function getCerudenStudioApi(): CerudenStudioBridgeApi | undefined {
  if (typeof window === 'undefined') {
    return undefined
  }
  const api = (window as { api?: ExtendedPerientWindowApi }).api
  return api?.perient?.studio
}

export function getCerudenCanvasApi(): CerudenCanvasBridgeApi | undefined {
  if (typeof window === 'undefined') {
    return undefined
  }
  const api = (window as { api?: ExtendedPerientWindowApi }).api
  return api?.perient?.canvas
}
