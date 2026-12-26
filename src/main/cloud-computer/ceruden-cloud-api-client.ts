// Ceruden Cloud managed control-plane HTTP API client (https://cloud.ceruden.com).
import { z } from 'zod'
import { lazyZodSchema } from '../../shared/schema/lazy-zod-schema'
import type { CerudenCloudAccountSummary } from '../../shared/cloud-computer/cloud-computer'
import { getMainHttpClient, type MainHttpClient } from '../network/http-client'
import { BoatApiClient } from './boat-api-client'
import { BoatApiError, parseJson, toApiError } from './boat-api-errors'

export const DEFAULT_CERUDEN_CLOUD_BASE_URL = 'https://cloud.ceruden.com'

const SERVICE = 'Ceruden Cloud'

export type CerudenCloudFetch = MainHttpClient['fetch']

const defaultFetch: CerudenCloudFetch = (url, init) =>
  getMainHttpClient().fetch(url, { ...init, credentials: 'omit' })

const ManagedAccountSchema = lazyZodSchema(() =>
  z.object({
    userId: z.string().min(1),
    handle: z.string().min(1),
    plan: z.enum(['cloud', 'pro']).nullable().catch(null),
    usedHours: z.number().finite().nonnegative().catch(0),
    includedHours: z.number().finite().nonnegative().catch(0),
    extraHours: z.number().finite().nonnegative().catch(0),
    canBuyHours: z.boolean().catch(false),
    renewsAt: z.number().finite().nullable().catch(null),
    on: z.number().int().nonnegative().catch(0),
    maxOn: z.number().int().nonnegative().catch(0),
    canSubscribe: z.boolean().catch(false)
  })
)

const AnythingSchema = lazyZodSchema(() => z.unknown())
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

/** Ceruden Cloud's account and billing. Its computers go through `computers`, in Boat's own API. */
export class CerudenCloudApiClient {
  readonly computers: BoatApiClient
  private readonly baseUrl: string
  private readonly token: string
  private readonly fetchImpl: CerudenCloudFetch
  private readonly timeoutMs: number

  constructor(credential: CerudenCloudCredential, options: CerudenCloudClientOptions = {}) {
    this.baseUrl = credential.baseUrl.replace(/\/+$/, '')
    this.token = credential.token
    this.fetchImpl = options.fetch ?? defaultFetch
    this.timeoutMs = options.timeoutMs ?? 20_000
    this.computers = new BoatApiClient(this.token, {
      base: `${this.baseUrl}/v1/boat`,
      service: SERVICE,
      ...(options.fetch ? { fetch: options.fetch } : {})
    })
  }

  async me(signal?: AbortSignal): Promise<CerudenCloudAccountSummary> {
    return this.request('GET', '/v1/me', ManagedAccountSchema, undefined, signal)
  }

  async createBillingPortal(): Promise<string> {
    return (await this.request('POST', '/v1/billing/portal', UrlResponseSchema, {})).url
  }

  async buyExtraHours(): Promise<string> {
    return (await this.request('POST', '/v1/billing/extra-hours', UrlResponseSchema, {})).url
  }

  async signOut(): Promise<void> {
    await this.request('DELETE', '/v1/session', AnythingSchema)
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'DELETE',
    pathname: string,
    schema: z.ZodType<T>,
    body?: Record<string, unknown>,
    signal?: AbortSignal
  ): Promise<T> {
    const timeout = AbortSignal.timeout(this.timeoutMs)
    let response: Response
    let text: string
    try {
      response = await this.fetchImpl(`${this.baseUrl}${pathname}`, {
        method,
        headers: {
          authorization: `Bearer ${this.token}`,
          ...(body ? { 'content-type': 'application/json' } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout
      })
      text = await response.text()
    } catch {
      signal?.throwIfAborted()
      throw new BoatApiError(null, null, 'Couldn’t reach Ceruden Cloud.', null, SERVICE)
    }
    if (!response.ok) {
      throw toApiError(response, parseJson(text), SERVICE)
    }
    const parsed = schema.safeParse(parseJson(text))
    if (!parsed.success) {
      throw new BoatApiError(
        200,
        'invalid_response',
        'Ceruden Cloud sent an answer Ceruden can’t read.',
        null,
        SERVICE
      )
    }
    return parsed.data
  }
}
