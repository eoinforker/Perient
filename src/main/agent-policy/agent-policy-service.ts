// Decides each agent tool call against the owner's policy, records it, and holds "ask" calls for approval.
import { randomUUID } from 'node:crypto'
import {
  classifyMcpTool,
  decideAction,
  type ActionRequest,
  type McpToolAnnotations
} from '../../shared/agent-policy/agent-action-policy'
import { approvalFingerprint, argsDigest } from '../../shared/agent-policy/agent-policy-hash'
import { AgentApprovals, type PendingApproval } from './agent-approvals'
import { AgentAuditLog } from './agent-audit-log'
import { AgentPolicyStore } from './agent-policy-store'

export type ToolCallCheck = {
  agentId: string
  integration: string
  tool: string
  args: unknown
  annotations?: McpToolAnnotations
}

export type ToolCallVerdict =
  | { effect: 'allow' }
  | { effect: 'deny'; message: string }
  | { effect: 'ask'; message: string; approvalId: string }

export class AgentPolicyService {
  constructor(
    readonly store = new AgentPolicyStore(),
    readonly approvals = new AgentApprovals(),
    readonly audit = new AgentAuditLog()
  ) {}

  async checkToolCall(check: ToolCallCheck): Promise<ToolCallVerdict> {
    const request: ActionRequest = {
      agentId: check.agentId,
      integration: check.integration,
      action: check.tool,
      actionClass: classifyMcpTool(check.tool, check.annotations)
    }
    const policy = await this.store.read()
    if (!policy.enabled) {
      return { effect: 'allow' }
    }
    const decision = decideAction(policy.rules, policy.defaults, request)
    const record = { ...request, argsDigest: argsDigest(check.args), decision: decision.effect }
    if (decision.effect === 'allow') {
      await this.audit.append({ ...record, outcome: 'forwarded' })
      return { effect: 'allow' }
    }
    if (decision.effect === 'deny') {
      await this.audit.append({ ...record, outcome: 'blocked' })
      return { effect: 'deny', message: `Blocked by your approval policy: ${check.tool}` }
    }
    const fingerprint = approvalFingerprint(request, check.args)
    if (this.approvals.takePass(fingerprint)) {
      await this.audit.append({ ...record, outcome: 'approved' })
      return { effect: 'allow' }
    }
    const held = await this.approvals.hold(
      request,
      fingerprint,
      `${check.integration}: ${check.tool}`
    )
    await this.audit.append({ ...record, outcome: 'held-for-approval' })
    return {
      effect: 'ask',
      approvalId: held.id,
      message: `${check.tool} is waiting for the owner's approval in Ceruden. Try again once it is approved.`
    }
  }

  /** Once: the same call may run once in the next 10 minutes. Always: an allow rule for this agent and action. */
  async approve(id: string, scope: 'once' | 'always'): Promise<PendingApproval | null> {
    const item = await this.approvals.resolve(id, true)
    if (item && scope === 'always') {
      await this.store.addRule({
        id: `approved-${randomUUID()}`,
        agentId: item.agentId,
        integration: item.integration,
        action: item.action,
        effect: 'allow'
      })
    }
    return item
  }

  async deny(id: string): Promise<PendingApproval | null> {
    const item = await this.approvals.resolve(id, false)
    if (item) {
      await this.audit.append({
        agentId: item.agentId,
        integration: item.integration,
        action: item.action,
        actionClass: item.actionClass,
        decision: 'ask',
        outcome: 'denied',
        argsDigest: item.fingerprint
      })
    }
    return item
  }
}

let service: AgentPolicyService | null = null

/** This process's policy service, created on first use. */
export function agentPolicyService(): AgentPolicyService {
  service ??= new AgentPolicyService()
  return service
}
