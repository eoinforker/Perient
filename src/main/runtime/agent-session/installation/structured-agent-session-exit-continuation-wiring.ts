import type { StructuredAgentSessionHost } from '../../../native-chat/agent-session-wire/host/structured-agent-session-host'
import type { StructuredAgentSessionRequestFailure } from '../../../native-chat/agent-session-wire/observations/structured-agent-session-request-failures'
import { StructuredAgentSessionExitContinuation } from '../../../native-chat/agent-session-wire/recovery/structured-agent-session-exit-continuation'
import type { StructuredAgentSessionRuntimeDeps } from './structured-agent-session-runtime-contract'

/** Restarts agents that die mid-turn, after the runtime's own readers hear of the failure. */
export function createExitContinuation(
  deps: StructuredAgentSessionRuntimeDeps,
  isReadOnly: (sessionId: string) => boolean,
  host: () => StructuredAgentSessionHost | null
): { onRequestFailure: (failure: StructuredAgentSessionRequestFailure) => void; stop: () => void } {
  const continuation = new StructuredAgentSessionExitContinuation({
    host,
    enabled: () => deps.restartsAfterExit?.() ?? false,
    heldElsewhere: (record) =>
      isReadOnly(record.sessionId) ||
      deps.hasOpenDispatch?.(record) === true ||
      deps.hasActiveWorkerDispatch?.(record.sessionId) === true,
    logger: deps.logger
  })
  return {
    onRequestFailure: (failure) => {
      deps.onRequestFailure?.(failure)
      continuation.onRequestFailure(failure)
    },
    stop: () => continuation.stop()
  }
}
