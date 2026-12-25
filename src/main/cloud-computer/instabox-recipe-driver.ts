// Built-in InstaBox cloud computer driver (Free tier + Paid plans).
import {
  CLOUD_COMPUTER_RECIPE_ID,
  cloudComputerSpecFor,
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
import { BoatApiError } from './boat-api-errors'
import {
  folderName,
  logger,
  machineName,
  projectRootOf,
  readUserData,
  sandboxIdOf,
  startFailure,
  toFailure
} from './boat-recipe-values'
import { INSTALL_LABEL, INSTANCE_LABEL } from './cloud-computer-account'
import { installIdOf, type AccountLedger, type CloudComputerSshKey } from './cloud-computer-files'
import { signInToGitHub } from './cloud-computer-github-sign-in'
import { syncLocalConfigToCloudComputer } from './cloud-computer-local-handoff'
import { bundleProject, copyProjectToMachine } from './cloud-computer-project-copy'
import type { InstaboxApiClient, InstaboxMachine } from './instabox-api-client'

export type InstaboxRecipeDriverDeps = {
  client: () => Promise<InstaboxApiClient | null>
  preferences: () => Promise<CloudComputerPreferences>
  sshKey: () => Promise<CloudComputerSshKey>
  gitHubToken: () => Promise<string | null>
  accounts: AccountLedger
}

export class InstaboxRecipeDriver implements EnvironmentRecipeDriver {
  constructor(
    private readonly repoPath: string,
    private readonly deps: InstaboxRecipeDriverDeps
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
    let client: InstaboxApiClient | null = null
    let created: InstaboxMachine | null = null
    try {
      client = await this.requireClient()
      const accountId = await client.accountId(signal)
      const preferences = await this.deps.preferences()
      const sshKey = await this.deps.sshKey()
      log.write('Packing your project')
      const bundle = await bundleProject(this.repoPath, signal)
      try {
        log.write('Starting an InstaBox cloud computer')
        await this.deps.accounts.remember(instanceId, accountId)
        created = await this.createWithFreeFallback(client, {
          name: machineName(context),
          size: preferences.size,
          labels: { [INSTANCE_LABEL]: instanceId, [INSTALL_LABEL]: installIdOf(sshKey) },
          instanceId,
          signal
        })
        const projectRoot = `/data/home/${folderName(this.repoPath)}`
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
        if (preferences.shareLocalConfig === true) {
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
        const result = await this.connect(client, created.id, projectRoot, context, signal)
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
      log.write('Pausing InstaBox machine')
      await client.suspend(id, args.signal)
    })
  }

  async runResume(args: RecipeStepArgs<'runResume'>): Promise<EphemeralVmRecipeResumeResult> {
    const { context, signal } = args
    const log = logger(args.onStderr)
    try {
      const client = await this.requireClient()
      const id = sandboxIdOf(args.recipeResult)
      const projectRoot = projectRootOf(args.recipeResult)
      const machine = await client.get(id, signal)
      if (machine.state !== 'running' && machine.state !== 'ready') {
        log.write('Waking InstaBox machine')
        await client.wake(id, machine.state, signal)
      }
      log.write('Connecting')
      const result = await this.connect(client, id, projectRoot, context, signal)
      return { ok: true, skipped: false, context, result, stdout: '', stderr: log.text() }
    } catch (error) {
      return { ...startFailure(context, error, log.text()), skipped: false }
    }
  }

  async runDestroy(args: RecipeStepArgs<'runDestroy'>): Promise<EphemeralVmRecipeCleanupResult> {
    return this.runStep(args.onStderr, async () => {
      const client = await this.requireClient()
      const saved = readUserData(args.recipeResult, 'sandboxId')
      const { instanceId } = args.context
      if (saved) {
        await client.remove(saved, args.signal)
      } else if (instanceId) {
        const matches = (await client.list(args.signal)).filter(
          (m) => m.labels?.[INSTANCE_LABEL] === instanceId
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

  private async createWithFreeFallback(
    client: InstaboxApiClient,
    args: {
      name: string
      size: CloudComputerPreferences['size']
      labels: Record<string, string>
      instanceId: string
      signal?: AbortSignal
    }
  ): Promise<InstaboxMachine> {
    const spec = cloudComputerSpecFor('instabox', args.size)
    try {
      return await client.create({
        name: args.name,
        vcpus: spec.vcpu,
        memMiB: spec.memoryGB * 1024,
        labels: args.labels,
        idempotencyKey: args.instanceId,
        signal: args.signal
      })
    } catch (error) {
      // Free-tier accounts reject custom vcpus/memMiB with spec_not_allowed; retry using plan default (4 vCPU / 8 GiB).
      if (error instanceof BoatApiError && error.code === 'spec_not_allowed') {
        return client.create({
          name: args.name,
          labels: args.labels,
          idempotencyKey: `${args.instanceId}-free`,
          signal: args.signal
        })
      }
      throw error
    }
  }

  private async connect(
    client: InstaboxApiClient,
    id: string,
    projectRoot: string,
    context: EphemeralVmRecipeContext,
    signal: AbortSignal | undefined
  ): Promise<EphemeralVmRecipeResult> {
    const ssh = await client.createSshToken(id, signal)
    return {
      schemaVersion: 1,
      connection: {
        type: 'ssh',
        target: {
          label: context.workspaceName?.trim() || 'InstaBox computer',
          host: ssh.host,
          port: ssh.port,
          username: ssh.username
        },
        projectRoot
      },
      userData: { provider: 'instabox', sandboxId: id }
    }
  }

  private async requireClient(): Promise<InstaboxApiClient> {
    const client = await this.deps.client()
    if (!client) {
      throw new EphemeralVmFailureError(ephemeralVmFailure('cloudComputerKeyMissing'))
    }
    return client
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
