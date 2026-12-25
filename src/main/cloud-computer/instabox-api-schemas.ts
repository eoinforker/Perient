import { z } from 'zod'
import { lazyZodSchema } from '../../shared/schema/lazy-zod-schema'

const DEFAULT_SSH_HOST = 'ssh.instabox.sh'
const DEFAULT_SSH_PORT = 2222

export const InstaboxMachineSchema = lazyZodSchema(() =>
  z.object({
    id: z.string().min(1),
    name: z.string().nullish().catch(null),
    state: z.string().default('unknown'),
    labels: z.record(z.string(), z.string()).nullish().catch(null),
    guestUser: z.string().nullish().catch(null),
    createdAt: z.string().nullish().catch(null),
    readyAt: z.string().nullish().catch(null),
    spec: z
      .object({
        vcpus: z.number().nullish().catch(null),
        memMiB: z.number().nullish().catch(null)
      })
      .nullish()
      .catch(null)
  })
)
export type InstaboxMachine = z.infer<typeof InstaboxMachineSchema>

export const InstaboxOperationSchema = lazyZodSchema(() =>
  z.object({
    id: z.string().min(1),
    machineId: z.string().nullish().catch(null),
    state: z.string(),
    phase: z.string().nullish().catch(null),
    error: z
      .union([
        z.string(),
        z.object({ message: z.string().optional(), code: z.string().optional() })
      ])
      .nullish()
      .catch(null),
    machine: InstaboxMachineSchema.nullish().catch(null)
  })
)

export const InstaboxMachineListSchema = lazyZodSchema(() =>
  z.union([
    z.array(InstaboxMachineSchema),
    z.object({ machines: z.array(InstaboxMachineSchema) }).transform((v) => v.machines),
    z.object({ items: z.array(InstaboxMachineSchema) }).transform((v) => v.items)
  ])
)

export const InstaboxMeSchema = lazyZodSchema(() =>
  z.object({
    id: z.string().nullish().catch(null),
    user: z
      .object({ id: z.string().nullish().catch(null) })
      .nullish()
      .catch(null),
    org: z
      .object({ id: z.string().nullish().catch(null) })
      .nullish()
      .catch(null)
  })
)

export const InstaboxExecSchema = lazyZodSchema(() =>
  z.object({
    stdout: z.string().nullish(),
    stderr: z.string().nullish(),
    exitCode: z.number().nullish(),
    timedOut: z.boolean().nullish()
  })
)

export const InstaboxSshTokenSchema = lazyZodSchema(() =>
  z.object({
    token: z.string().nullish().catch(null),
    username: z.string().nullish().catch(null),
    host: z.string().nullish().catch(null),
    port: z.number().int().positive().nullish().catch(null),
    command: z.string().nullish().catch(null),
    uri: z.string().nullish().catch(null)
  })
)

export type InstaboxSshAccess = {
  username: string
  host: string
  port: number
}

export function parseInstaboxSshAccess(
  raw: z.infer<typeof InstaboxSshTokenSchema>
): InstaboxSshAccess | null {
  if (raw.uri) {
    try {
      const parsed = new URL(raw.uri)
      if (parsed.username && parsed.hostname) {
        return {
          username: decodeURIComponent(parsed.username),
          host: parsed.hostname,
          port: parsed.port ? Number(parsed.port) : DEFAULT_SSH_PORT
        }
      }
    } catch {
      // Fall through to command or explicit fields.
    }
  }
  if (raw.command) {
    const portMatch = /-p\s+(\d{1,5})/.exec(raw.command)
    const targetMatch = /\b(ibssh_[^\s@]+)@([^\s:]+)(?::(\d{1,5}))?/.exec(raw.command)
    if (targetMatch) {
      return {
        username: targetMatch[1],
        host: targetMatch[2],
        port: Number(targetMatch[3] ?? portMatch?.[1] ?? DEFAULT_SSH_PORT)
      }
    }
  }
  const username = raw.username ?? raw.token
  if (username) {
    return {
      username,
      host: raw.host || DEFAULT_SSH_HOST,
      port: raw.port ?? DEFAULT_SSH_PORT
    }
  }
  return null
}

export function extractInstaboxError(
  body: unknown,
  status: number
): { code: string | null; message: string } {
  if (
    body &&
    typeof body === 'object' &&
    'error' in body &&
    body.error &&
    typeof body.error === 'object'
  ) {
    const err = body.error
    const code = 'code' in err && typeof err.code === 'string' ? err.code : null
    const message =
      'message' in err && typeof err.message === 'string' ? err.message : `HTTP ${status}`
    return { code, message }
  }
  if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') {
    return { code: null, message: body.message }
  }
  return { code: null, message: `InstaBox returned HTTP ${status}` }
}
