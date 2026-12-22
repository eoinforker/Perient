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
  promoteToVite?: (args: {
    targetDir: string
    projectName: string
    html: string
    css?: string
  }) => Promise<{ projectDir: string; filesWritten: readonly string[] }>
}

type ExtendedCerudenWindowApi = {
  cerudenTools?: {
    studio?: CerudenStudioBridgeApi
    canvas?: CerudenCanvasBridgeApi
  }
}

export function getCerudenStudioApi(): CerudenStudioBridgeApi | undefined {
  if (typeof window === 'undefined') {
    return undefined
  }
  const api = (window as { api?: ExtendedCerudenWindowApi }).api
  return api?.cerudenTools?.studio
}

export function getCerudenCanvasApi(): CerudenCanvasBridgeApi | undefined {
  if (typeof window === 'undefined') {
    return undefined
  }
  const api = (window as { api?: ExtendedCerudenWindowApi }).api
  return api?.cerudenTools?.canvas
}
