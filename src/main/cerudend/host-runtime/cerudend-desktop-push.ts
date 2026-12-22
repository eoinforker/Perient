import process from 'node:process'
import { getAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import { DesktopPushService } from '../../runtime/push/desktop-push-service'
import { resolvePushGatewayOrigin } from '../../runtime/push/push-gateway-origin'
import type { CerudenRuntimeService } from '../../runtime/ceruden-runtime'
import type { CerudenRuntimeRpcServer } from '../../runtime/rpc/server/runtime-rpc'

/** Phones register push tokens with this host; the service stops when cerudend quits. */
export function startCerudendDesktopPushService(
  runtime: CerudenRuntimeService,
  runtimeRpc: CerudenRuntimeRpcServer
): void {
  const pushService = DesktopPushService.create({
    runtime,
    runtimeRpc,
    gatewayUrl: resolvePushGatewayOrigin(process.env, getAppEnvironment().isPackaged())
  })
  pushService?.start()
  getAppEnvironment().onWillQuit(() => pushService?.stop())
}
