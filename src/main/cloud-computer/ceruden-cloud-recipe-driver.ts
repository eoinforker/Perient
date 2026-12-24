// Built-in Ceruden Cloud managed computer driver (1-click sign-in, Local → Cloud handoff, ceruden-server pairing).
import {
  CLOUD_COMPUTER_RECIPE_ID,
  type CloudComputerPreferences
} from '../../shared/cloud-computer/cloud-computer'
import {
  EphemeralVmFailureError,
  ephemeralVmFailure
} from '../../shared/remote-runtime/ephemeral-vm-recipes/ephemeral-vm-failure-copy'
import type {
  EphemeralVmRecipeCleanupResult,
  EphemeralVmRecipeContext,
  EphemeralVmRecipeResumeResult,
  EphemeralVmRecipeStartResult
} from '../../shared/remote-runtime/ephemeral-vm-recipes/ephemeral-vm-recipe-runner'
import type { EphemeralVmRecipeResult } from '../../shared/remote-runtime/ephemeral-vm-recipes/ephemeral-vm-recipes'
import type {
  EnvironmentRecipeDriver,
  RecipeStepArgs
} from '../environment-providers/environment-recipe-driver'
import {
  folderName,
  logger,
  machineName,
  projectRootOf,
  readUserData,
  sandboxIdOf,
  startFailure,
  toFailure,
  ttlSecondsOf
} from './boat-recipe-values'
import type { CerudenCloudApiClient } from './ceruden-cloud-api-client'
import { INSTALL_LABEL, INSTANCE_LABEL } from './cloud-computer-account'
import { installIdOf, type AccountLedger, type CloudComputerSshKey } from './cloud-computer-files'
import { signInToGitHub } from './cloud-computer-github-sign-in'
import { syncLocalConfigToCloudComputer } from './cloud-computer-local-handoff'
import { bundleProject, copyProjectToMachine } from './cloud-computer-project-copy'
import type { CloudflareSandboxRecord } from './cloudflare-sandbox-api-client'

export type CerudenCloudRecipeDriverDeps = {
  client: () => Promise<CerudenCloudApiClient | null>
  preferences: () => Promise<CloudComputerPreferences>
  sshKey: () => Promise<CloudComputerSshKey>
  gitHubToken: () => Promise<string | null>
  accounts: AccountLedger
}

export class CerudenCloudRecipeDriver implements EnvironmentRecipeDriver {
  constructor(
    private readonly repoPath: string,
    private readonly deps: CerudenCloudRecipeDriverDeps
  ) {}

  async runCreate(args: RecipeStepArgs<'runCreate'>): Promise<EphemeralVmRecipeStartResult> {
    const { signal } = args
    const instanceId = args.context?.instanceId ?? crypto.randomUUID()
    const context: EphemeralVmRecipeContext = {
      ...args.context,
      instanceId,
      recipeId: CLOUD_COMPUTER_RECIPE_ID,
      repoPath: this.repoPath
    }
    const log = logger(args.onStderr)
    let client: CerudenCloudApiClient | null = null
    let created: CloudflareSandboxRecord | null = null
    try {
      client = await this.requireClient()
      const accountId = await client.accountId(signal)
      const preferences = await this.deps.preferences()
      const sshKey = await this.deps.sshKey()
      log.write('Packing your project')
      const bundle = await bundleProject(this.repoPath, signal)
      try {
        log.write('Starting your Ceruden Cloud computer')
        await this.deps.accounts.remember(instanceId, accountId)
        created = await client.create({
          id: `cc-${instanceId.slice(0, 12)}`,
          name: machineName(context),
          size: preferences.size,
          labels: { [INSTANCE_LABEL]: instanceId, [INSTALL_LABEL]: installIdOf(sshKey) },
          sleepAfterSeconds: ttlSecondsOf(preferences),
          signal
        })
        const projectRoot = `/workspace/${folderName(this.repoPath)}`
        await copyProjectToMachine({
          client,
          sandboxId: created.id,
          bundle,
          projectRoot,
          signal,
          onProgress: (percent) => log.write(`Copying your project: ${percent}%`)
        })
        if (preferences.shareGitHubSignIn) {
          const token = await this.deps.gitHubToken()
          const signedIn = token && (await signInToGitHub(client, created.id, token, signal))
          log.write(signedIn ? 'Signed in to GitHub' : 'Couldn’t sign in to GitHub, continuing')
        }
        if (preferences.shareLocalConfig !== false) {
          const synced = await syncLocalConfigToCloudComputer(
            client,
            created.id,
            signal ? { signal } : {}
          )
          if (synced > 0) {
            log.write(`Synced ${synced} local MCP/skill file(s)`)
          }
        }
        log.write('Connecting')
        const result = await this.connect(client, created.id, projectRoot, signal)
        return { ok: true, context, result, stdout: '', stderr: log.text() }
      } finally {
        await bundle.dispose()
      }
    } catch (error) {
      if (client && created) {
        await client.remove(created.id).catch(() => undefined)
      }
      return startFailure(context, error, log.text())
    }
  }

  async runSuspend(args: RecipeStepArgs<'runSuspend'>): Promise<EphemeralVmRecipeCleanupResult> {
    return this.runStep(args.onStderr, async (log) => {
      const client = await this.requireClient()
      const id = sandboxIdOf(args.recipeResult)
      log.write('Putting your Ceruden Cloud computer to sleep')
      await client.sleep(id, args.signal)
    })
  }

  async runResume(args: RecipeStepArgs<'runResume'>): Promise<EphemeralVmRecipeResumeResult> {
    const { context, signal } = args
    const log = logger(args.onStderr)
    try {
      const client = await this.requireClient()
      const id = sandboxIdOf(args.recipeResult)
      const projectRoot = projectRootOf(args.recipeResult)
      log.write('Waking your Ceruden Cloud computer')
      await client.wake(id, signal)
      const result = await this.connect(client, id, projectRoot, signal)
      return { ok: true, skipped: false, context, result, stdout: '', stderr: log.text() }
    } catch (error) {
      return { ...startFailure(context, error, log.text()), skipped: false }
    }
  }

  async runDestroy(args: RecipeStepArgs<'runDestroy'>): Promise<EphemeralVmRecipeCleanupResult> {
    return this.runStep(args.onStderr, async (log) => {
      const client = await this.requireClient()
      const saved = readUserData(args.recipeResult, 'sandboxId')
      const { instanceId } = args.context
      if (saved) {
        log.write('Deleting your Ceruden Cloud computer')
        await client.remove(saved, args.signal)
      } else if (instanceId) {
        const matches = (await client.list(args.signal)).filter(
          (s) => s.labels?.[INSTANCE_LABEL] === instanceId
        )
        for (const match of matches) {
          await client.remove(match.id, args.signal)
        }
      }
      if (instanceId) {
        await this.deps.accounts.forget(instanceId)
      }
    })
  }

  private async requireClient(): Promise<CerudenCloudApiClient> {
    const client = await this.deps.client()
    if (!client) {
      throw new EphemeralVmFailureError(ephemeralVmFailure('cloudComputerKeyMissing'))
    }
    return client
  }

  private async connect(
    client: CerudenCloudApiClient,
    sandboxId: string,
    projectRoot: string,
    signal?: AbortSignal
  ): Promise<EphemeralVmRecipeResult> {
    const conn = await client.connect(sandboxId, projectRoot, signal)
    return {
      schemaVersion: 1,
      connection: {
        type: 'ceruden-server',
        pairingCode: conn.pairingCode,
        projectRoot: conn.projectRoot
      },
      userData: {
        provider: 'ceruden-cloud',
        sandboxId,
        projectRoot: conn.projectRoot
      }
    }
  }

  private async runStep(
    onStderr: ((chunk: string) => void) | undefined,
    step: (log: ReturnType<typeof logger>) => Promise<void>
  ): Promise<EphemeralVmRecipeCleanupResult> {
    const log = logger(onStderr)
    const base = { skipped: false, stdout: '', signal: null }
    try {
      await step(log)
      return { ...base, ok: true, stderr: log.text(), exitCode: 0 }
    } catch (error) {
      return { ...base, ok: false, stderr: log.text(), exitCode: null, ...toFailure(error) }
    }
  }
}
