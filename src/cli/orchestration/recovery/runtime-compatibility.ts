import { basename } from 'node:path'
import { RuntimeClientError } from '../../runtime/connection/types'

// A packaged launcher and a shared tool process publish CERUDEN_CLI_COMMAND as their executable's path.
function compatibilityCommand(
  raw: string | undefined
): 'ceruden' | 'ceruden-ide' | 'ceruden-dev' | undefined {
  const name = basename((raw ?? '').trim().replaceAll('\\', '/'))
    .replace(/\.(exe|cmd)$/i, '')
    .toLowerCase()
  return name === 'ceruden' || name === 'ceruden-ide' || name === 'ceruden-dev' ? name : undefined
}

export function resolveCompatibilityCliCommand(): 'ceruden' | 'ceruden-ide' | 'ceruden-dev' {
  return (
    compatibilityCommand(process.env.CERUDEN_CLI_COMMAND) ??
    (process.platform === 'linux' ? 'ceruden-ide' : 'ceruden')
  )
}

export function resolvePackagedWindowsCompatibilityCommand():
  | 'ceruden'
  | 'ceruden-ide'
  | undefined {
  if (process.env.CERUDEN_WINDOWS_PACKAGED_CLI_LAUNCHER !== '1') {
    return undefined
  }
  const command = compatibilityCommand(process.env.CERUDEN_CLI_COMMAND)
  if (command === 'ceruden' || command === 'ceruden-ide') {
    return command
  }
  throw new RuntimeClientError(
    'invalid_argument',
    'The packaged Ceruden launcher did not provide a valid resume command. No question was created.'
  )
}

export async function flushOrchestrationStdout(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    process.stdout.write('', (error) => {
      if (error) {
        reject(error)
      } else {
        resolve()
      }
    })
  })
}

export function isDevCliInvocation(): boolean {
  return (
    process.env.CERUDEN_DEV_CLI_INVOCATION === '1' ||
    (process.env.CERUDEN_USER_DATA_PATH?.includes('ceruden-dev') ?? false)
  )
}

// Linux desktop installs the app CLI as `ceruden-ide` (GNOME's screen reader owns `ceruden`), while
// Ceruden terminals advertise their shim via CERUDEN_CLI_COMMAND, dev launchers are `ceruden-dev`, and
// SSH/headless Node CLIs stay `ceruden`.
export function resolveInvokedCliCommand(): string {
  if (process.platform !== 'linux') {
    return 'ceruden'
  }
  const configured = process.env.CERUDEN_CLI_COMMAND?.trim()
  if (configured) {
    return basename(configured)
  }
  if (isDevCliInvocation()) {
    return 'ceruden-dev'
  }
  return process.env.ELECTRON_RUN_AS_NODE === '1' ? 'ceruden-ide' : 'ceruden'
}

// Command lines only: leaves `name:ceruden`, paths, `ceruden://`, `ceruden-ide` and quoted `ceruden` names intact.
const CLI_COMMAND_WORD = /(^|[\s`(])ceruden(?=\s|$)/gm
// Skip whole quoted flag values (e.g. `--environment 'run ceru dev'`) so no alternative rewrites inside them.
const NEXT_STEP_CLI_COMMAND_SEGMENT =
  /((?:^|[\s(`])--?[a-zA-Z0-9][-\w]*[=\s](?:'(?:[^']|'\\'')*'|"(?:[^"\\]|\\.)*"))|(^|[`$']\s*|\b(?:Run|run)\s+)ceruden(?=\s|$)/gm

export function withInvokedCliCommand(text: string): string {
  const command = resolveInvokedCliCommand()
  return command === 'ceruden'
    ? text
    : text.replace(CLI_COMMAND_WORD, (_match, prefix: string) => `${prefix}${command}`)
}

export function withInvokedCliCommandInNextStep(text: string): string {
  const command = resolveInvokedCliCommand()
  return command === 'ceruden'
    ? text
    : text.replace(
        NEXT_STEP_CLI_COMMAND_SEGMENT,
        (match, flagValue: string | undefined, prefix: string | undefined) =>
          flagValue !== undefined ? match : `${prefix ?? ''}${command}`
      )
}

export function withInvokedCliCommandInErrorData(data: unknown): unknown {
  if (!data || typeof data !== 'object' || !('nextSteps' in data)) {
    return data
  }
  const rawSteps = (data as { nextSteps?: unknown }).nextSteps
  if (!Array.isArray(rawSteps)) {
    return data
  }
  return {
    ...data,
    nextSteps: rawSteps.map((step) =>
      typeof step === 'string' ? withInvokedCliCommandInNextStep(step) : step
    )
  }
}
