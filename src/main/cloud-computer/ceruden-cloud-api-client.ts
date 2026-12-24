// Ceruden Cloud managed control-plane HTTP API client (https://cloud.ceruden.com).
import { z } from 'zod'
import { lazyZodSchema } from '../../shared/schema/lazy-zod-schema'
import type {
  CerudenCloudAccountSummary,
  CerudenCloudBillingPack,
  CloudComputerSize
} from '../../shared/cloud-computer/cloud-computer'
import { getMainHttpClient, type MainHttpClient } from '../network/http-client'
import { BoatApiError, parseJson } from './boat-api-errors'
import type {
  CloudComputerCommandResult,
  CloudComputerExecClient
} from './cloud-computer-exec-client'
import {
  CloudflareSandboxApiClient,
  type CloudflareSandboxRecord
} from './cloudflare-sandbox-api-client'

export const DEFAULT_CERUDEN_CLOUD_BASE_URL = 'https://cloud.ceruden.com'

export type CerudenCloudFetch = MainHttpClient['fetch']

const defaultFetch: CerudenCloudFetch = (url, init) =>
  getMainHttpClient().fetch(url, { ...init, credentials: 'omit' })

const ManagedAccountSchema = lazyZodSchema(() =>
  z.object({
    userId: z.string().min(1),
    handle: z.string().min(1),
    email: z.string().nullable().optional().catch(null),
    plan: z.enum(['free', 'pro', 'team']).catch('free'),
    balanceCents: z.number().finite().catch(0),
    activeSandboxes: z.number().int().nonnegative().catch(0),
    maxConcurrentSandboxes: z.number().int().positive().catch(3),
    billingEnabled: z.boolean().catch(false)
  })
)

const UrlResponseSchema = lazyZodSchema(() =>
  z.object({
    url: z.string().url()
  })
)

export type CerudenCloudCredential = {
  baseUrl: string
  token: string
}

export function resolveCerudenCloudBaseUrl(override?: string | null): string {
  const raw =
    override?.trim() || process.env.CERUDEN_CLOUD_URL?.trim() || DEFAULT_CERUDEN_CLOUD_BASE_URL
  return raw.replace(/\/+$/, '')
}

/**
 * Parses either a bare session token (`cer_…`) targeting `DEFAULT_CERUDEN_CLOUD_BASE_URL`
 * or `https://custom-host|cer_…` for self-hosted Ceruden Cloud control planes.
 */
export function parseCerudenCloudCredential(
  raw: string,
  fallbackBaseUrl?: string
): CerudenCloudCredential | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return null
  }
  const pipe = trimmed.indexOf('|')
  if (pipe > 0) {
    const baseUrl = trimmed.slice(0, pipe).trim().replace(/\/+$/, '')
    const token = trimmed.slice(pipe + 1).trim()
    if (!baseUrl || !token) {
      return null
    }
    return { baseUrl, token }
  }
  return { baseUrl: resolveCerudenCloudBaseUrl(fallbackBaseUrl), token: trimmed }
}

export function formatCerudenCloudCredential(cred: CerudenCloudCredential): string {
  const normalized = cred.baseUrl.replace(/\/+$/, '')
  if (normalized === DEFAULT_CERUDEN_CLOUD_BASE_URL) {
    return cred.token
  }
  return `${normalized}|${cred.token}`
}

export type CerudenCloudClientOptions = {
  fetch?: CerudenCloudFetch
  timeoutMs?: number
}

/** HTTP client for Ceruden Cloud: account, credit balance, Stripe billing, and managed sandboxes. */
export class CerudenCloudApiClient implements CloudComputerExecClient {
  readonly baseUrl: string
  private readonly token: string
  private readonly fetchImpl: CerudenCloudFetch
  private readonly timeoutMs: number
  private readonly sandboxClient: CloudflareSandboxApiClient

  constructor(credential: CerudenCloudCredential, options: CerudenCloudClientOptions = {}) {
    this.baseUrl = credential.baseUrl.replace(/\/+$/, '')
    this.token = credential.token
    this.fetchImpl = options.fetch ?? defaultFetch
    this.timeoutMs = options.timeoutMs ?? 20_000
    this.sandboxClient = new CloudflareSandboxApiClient(
      { baseUrl: this.baseUrl, token: this.token },
      options.fetch ? { fetch: options.fetch } : {}
    )
  }

  async me(signal?: AbortSignal): Promise<CerudenCloudAccountSummary> {
    const data = await this.requestJson('GET', '/v1/me', undefined, signal)
    const parsed = ManagedAccountSchema.safeParse(data)
    if (!parsed.success) {
      throw new BoatApiError(
        null,
        'invalid_response',
        'Ceruden Cloud returned an unexpected account payload.'
      )
    }
    return {
      userId: parsed.data.userId,
      handle: parsed.data.handle,
      email: parsed.data.email ?? null,
      plan: parsed.data.plan,
      balanceCents: parsed.data.balanceCents,
      activeSandboxes: parsed.data.activeSandboxes,
      maxConcurrentSandboxes: parsed.data.maxConcurrentSandboxes,
      billingEnabled: parsed.data.billingEnabled
    }
  }

  async accountId(signal?: AbortSignal): Promise<string> {
    const account = await this.me(signal)
    return account.userId
  }

  async createCheckout(pack: CerudenCloudBillingPack, signal?: AbortSignal): Promise<string> {
    const data = await this.requestJson('POST', '/v1/billing/checkout', { pack }, signal)
    const parsed = UrlResponseSchema.safeParse(data)
    if (!parsed.success) {
      throw new BoatApiError(
        null,
        'invalid_response',
        'Ceruden Cloud did not return a checkout URL.'
      )
    }
    return parsed.data.url
  }

  async createBillingPortal(signal?: AbortSignal): Promise<string> {
    const data = await this.requestJson('POST', '/v1/billing/portal', {}, signal)
    const parsed = UrlResponseSchema.safeParse(data)
    if (!parsed.success) {
      throw new BoatApiError(
        null,
        'invalid_response',
        'Ceruden Cloud did not return a billing portal URL.'
      )
    }
    return parsed.data.url
  }

  list(signal?: AbortSignal): Promise<CloudflareSandboxRecord[]> {
    return this.sandboxClient.list(signal)
  }

  create(input: {
    id: string
    name: string
    size: CloudComputerSize
    labels: Record<string, string>
    sleepAfterSeconds: number | null
    signal?: AbortSignal
  }): Promise<CloudflareSandboxRecord> {
    return this.sandboxClient.create(input)
  }

  sleep(id: string, signal?: AbortSignal): Promise<void> {
    return this.sandboxClient.sleep(id, signal)
  }

  wake(id: string, signal?: AbortSignal): Promise<void> {
    return this.sandboxClient.wake(id, signal)
  }

  async remove(id: string, signal?: AbortSignal): Promise<void> {
    await this.sandboxClient.remove(id, signal)
  }

  upload(id: string, targetPath: string, bytes: Uint8Array, signal?: AbortSignal): Promise<void> {
    return this.sandboxClient.upload(id, targetPath, bytes, signal)
  }

  run(
    id: string,
    body: { command: string; cwd?: string; timeoutSeconds?: number },
    signal?: AbortSignal
  ): Promise<CloudComputerCommandResult> {
    return this.sandboxClient.run(id, body, signal)
  }

  connect(
    id: string,
    projectRoot: string,
    signal?: AbortSignal
  ): Promise<{ pairingCode: string; projectRoot: string }> {
    return this.sandboxClient.connect(id, projectRoot, signal)
  }

  private async requestJson(
    method: 'GET' | 'POST',
    pathname: string,
    body?: Record<string, unknown>,
    signal?: AbortSignal
  ): Promise<unknown> {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs)
    const abortFromParent = (): void => controller.abort()
    signal?.addEventListener('abort', abortFromParent, { once: true })
    try {
      const res = await this.fetchImpl(`${this.baseUrl}${pathname}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.token}`,
          Accept: 'application/json',
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: controller.signal
      })
      const text = await res.text()
      const parsed = text ? parseJson(text) : null
      if (!res.ok) {
        const message =
          parsed && typeof parsed === 'object' && typeof Reflect.get(parsed, 'error') === 'string'
            ? String(Reflect.get(parsed, 'error'))
            : `Ceruden Cloud returned HTTP ${res.status}.`
        const code =
          parsed && typeof parsed === 'object' && typeof Reflect.get(parsed, 'code') === 'string'
            ? String(Reflect.get(parsed, 'code'))
            : null
        throw new BoatApiError(res.status, code, message)
      }
      return parsed
    } catch (error) {
      if (error instanceof BoatApiError) {
        throw error
      }
      throw new BoatApiError(
        null,
        'network',
        error instanceof Error ? error.message : 'Could not reach Ceruden Cloud.'
      )
    } finally {
      clearTimeout(timeout)
      signal?.removeEventListener('abort', abortFromParent)
    }
  }
}
