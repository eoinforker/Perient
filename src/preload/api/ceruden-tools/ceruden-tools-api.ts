// Clean-room MIT IPC contract for Ceruden desktop tools (Tailscale, Share, Design, Runners, Hygiene, Studio, Canvas, Cloud).
import type {
  CerudenCloudCreateSandboxArgs,
  CerudenCloudProvider,
  CerudenCloudSandbox,
  CerudenCloudStatus
} from '../../../shared/cloud-sandbox'

export type {
  CerudenCloudCreateSandboxArgs,
  CerudenCloudProvider,
  CerudenCloudSandbox,
  CerudenCloudStatus
}

export type PerientTailscaleConnectionState = 'connected' | 'stopped' | 'not-installed' | 'error'

export type PerientTailscaleStatus = {
  readonly state: PerientTailscaleConnectionState
  readonly binaryFound: boolean
  readonly daemonRunning: boolean
  readonly serving: boolean
  readonly httpsServeEnabled: boolean | null
  readonly magicDnsName: string | null
  readonly tailnetIpv4Addresses: readonly string[]
  readonly httpsUrl: string | null
  readonly localHost: string | null
  readonly localPort: number | null
  readonly servePort: number | null
  readonly defaultPort: number
  readonly error?: string
}

export type PerientTailscaleStartArgs = {
  readonly port?: number
  readonly targetHost?: string
  readonly servePort?: number
}

export type PerientTailscaleStopResult = {
  readonly stopped: boolean
  readonly status: PerientTailscaleStatus
}

export type PerientShoulderScope = 'read-only' | 'guided'

export type PerientShoulderSessionSummary = {
  readonly id: string
  readonly label: string
  readonly scope: PerientShoulderScope
  readonly url: string
  readonly createdAt: number
  readonly expiresAt: number
  readonly auditCount: number
}

export type PerientShoulderCreateArgs = {
  readonly scope: PerientShoulderScope
  readonly ttlMinutes: number
  readonly label?: string
}

export type PerientShoulderCreateResult = {
  readonly session: PerientShoulderSessionSummary
  readonly baseUrl: string
}

export type PerientShoulderRevokeResult = {
  readonly revoked: boolean
  readonly serverStopped: boolean
}

export type PerientShoulderAuditItem = {
  readonly sessionId: string
  readonly sessionLabel: string
  readonly seq: number
  readonly at: string
  readonly role: 'read' | 'write'
  readonly tokenId: string
  readonly method: string
  readonly path: string
  readonly action: string
  readonly status: number
  readonly detail?: string
}

export type PerientDesignAuditArgs = { readonly workspacePath: string }

export type PerientDesignAuditIssue = {
  readonly severity: 'error' | 'warning'
  readonly code:
    | 'invalid_hex'
    | 'broken_alias'
    | 'alias_cycle'
    | 'contrast_fail'
    | 'duplicate_value'
  readonly path: string
  readonly message: string
}

export type PerientDesignAuditContrastCheck = {
  readonly label: string
  readonly foreground: string
  readonly background: string
  readonly ratio: number
  readonly pass: boolean
  readonly aaLarge?: boolean
  readonly aaaNormal?: boolean
  readonly suggestedFg?: string
  readonly inferred?: boolean
}

export type PerientDesignAuditSummary = {
  readonly workspacePath: string
  readonly scannedFiles: number
  readonly sourceFiles: readonly string[]
  readonly tokenCount: number
  readonly groups: {
    readonly color: number
    readonly spacing: number
    readonly radius: number
    readonly fontSize: number
    readonly fontFamily: number
    readonly shadow: number
  }
  readonly valid: boolean
  readonly contrastSummary: {
    readonly total: number
    readonly aaPass: number
    readonly aaFail: number
    readonly aaaPass: number
  }
  readonly contrastChecks: readonly PerientDesignAuditContrastCheck[]
  readonly issues: readonly PerientDesignAuditIssue[]
}

export type CerudenRunnerEntry = {
  readonly id: string
  readonly name: string
  readonly shortName: string
  readonly defaultBaseUrl: string
  readonly probePath: string
  readonly defaultPort: number
  readonly docsUrl: string
  readonly api: 'openai-completions'
  readonly endpointType: string
  readonly defaultApiKeyEnvVar: string
  readonly supportsRemoteBridge: boolean
  readonly summary: string
  readonly notes: readonly string[]
}

export type CerudenRunnerProbeResult = {
  readonly id: string
  readonly name: string
  readonly baseUrl: string
  readonly probeUrl: string
  readonly reachable: boolean
  readonly statusCode?: number
  readonly latencyMs: number
  readonly models: readonly string[]
  readonly error?: string
}

export type CerudenHygieneAuditCheck = {
  readonly id: string
  readonly category: 'secrets' | 'licenses' | 'metadata' | 'headers' | 'brand-tokens'
  readonly label: string
  readonly status: 'pass' | 'warn' | 'fail'
  readonly detail: string
  readonly locations?: readonly string[]
  readonly remediation?: string
}

export type CerudenHygieneAuditSummary = {
  readonly workspacePath: string
  readonly target: string
  readonly scannedFiles: number
  readonly truncated: boolean
  readonly score: number
  readonly counts: { readonly pass: number; readonly warn: number; readonly fail: number }
  readonly checks: readonly CerudenHygieneAuditCheck[]
  readonly designSignals?: {
    readonly scannedFiles: number
    readonly cssTokenCount: number
    readonly rawHexDriftCount: number
    readonly baselineJuryComposite: number
  }
  readonly note?: string
  readonly markdown: string
}

export type CerudenStudioSnapshotSummary = {
  readonly id: string
  readonly filePath: string
  readonly createdAt: number
  readonly summary: string
}

export type PerientToolsApi = {
  tailscale: {
    getStatus: () => Promise<PerientTailscaleStatus>
    start: (args?: PerientTailscaleStartArgs) => Promise<PerientTailscaleStatus>
    stop: () => Promise<PerientTailscaleStopResult>
  }
  shoulder: {
    listSessions: () => Promise<PerientShoulderSessionSummary[]>
    createSession: (args: PerientShoulderCreateArgs) => Promise<PerientShoulderCreateResult>
    revokeSession: (id: string) => Promise<PerientShoulderRevokeResult>
    getAuditLog: () => Promise<PerientShoulderAuditItem[]>
  }
  runDesignAudit: (args: PerientDesignAuditArgs) => Promise<PerientDesignAuditSummary>
  runners: {
    listCatalog: () => Promise<CerudenRunnerEntry[]>
    probe: (args: { id: string; baseUrl?: string }) => Promise<CerudenRunnerProbeResult>
    generateColabNotebook: (args: {
      modelId: string
      quantization?: string
    }) => Promise<{ filename: string; notebookJson: string }>
    renderModelsYaml: (args: {
      runnerId: string
      baseUrl: string
      modelIds: readonly string[]
    }) => Promise<{ yaml: string }>
  }
  hygiene: {
    runAudit: (args: { workspacePath: string }) => Promise<CerudenHygieneAuditSummary>
    exportSarif: (args: {
      workspacePath: string
    }) => Promise<{ sarifJson: string; findingCount: number }>
  }
  studio: {
    applySourcePatch: (args: {
      workspacePath: string
      filePath: string
      line?: number
      search: string
      replace: string
      snapshotId?: string
    }) => Promise<{ applied: boolean; snapshotId: string; filePath: string; diffPreview: string }>
    undoSourcePatch: (args: {
      workspacePath: string
      snapshotId: string
    }) => Promise<{ restored: boolean; filePath: string }>
    listSnapshots: (args: {
      workspacePath: string
    }) => Promise<readonly CerudenStudioSnapshotSummary[]>
    saveDesignRules: (args: {
      workspacePath: string
      rulesMarkdown: string
    }) => Promise<{ path: string; bytesWritten: number }>
  }
  canvas: {
    promoteToVite: (args: {
      targetDir: string
      projectName: string
      html: string
      css?: string
    }) => Promise<{ projectDir: string; filesWritten: readonly string[] }>
  }
  cloud: {
    getStatus: () => Promise<CerudenCloudStatus>
    createSandbox: (args: {
      name: string
      repoUrl?: string
      region?: string
      provider?: CerudenCloudProvider
    }) => Promise<CerudenCloudSandbox>
    stopSandbox: (id: string) => Promise<{ stopped: boolean }>
  }
}
