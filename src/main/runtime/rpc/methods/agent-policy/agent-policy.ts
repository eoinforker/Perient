// The owner's approval policy over agent tool calls: rules, held approvals and the audit log.
import { defineMethod } from '../../core'
import {
  AgentApprovalResolve,
  AgentAuditPage,
  AgentPolicySet
} from '../../../../../shared/rpc-contract/agent-policy/agent-policy-params'
import { agentPolicyService } from '../../../../agent-policy/agent-policy-service'

export const AGENT_POLICY_METHODS = [
  defineMethod({
    name: 'agentPolicy.get',
    permission: 'settings-write',
    share: 'not-shared',
    params: null,
    handler: async () => agentPolicyService().store.read()
  }),
  defineMethod({
    name: 'agentPolicy.set',
    permission: 'settings-write',
    share: 'not-shared',
    params: AgentPolicySet,
    handler: async (params) => agentPolicyService().store.write(params)
  }),
  defineMethod({
    name: 'agentPolicy.approvals.list',
    permission: 'settings-write',
    share: 'not-shared',
    params: null,
    handler: async () => ({ approvals: await agentPolicyService().approvals.list() })
  }),
  defineMethod({
    name: 'agentPolicy.approvals.resolve',
    permission: 'settings-write',
    share: 'not-shared',
    params: AgentApprovalResolve,
    handler: async (params) => {
      const service = agentPolicyService()
      const resolved = params.approve
        ? await service.approve(params.id, params.scope ?? 'once')
        : await service.deny(params.id)
      return { resolved: resolved !== null }
    }
  }),
  defineMethod({
    name: 'agentPolicy.audit.page',
    permission: 'settings-write',
    share: 'not-shared',
    params: AgentAuditPage,
    handler: async (params) =>
      agentPolicyService().audit.page(params.offset ?? 0, params.limit ?? 100)
  }),
  defineMethod({
    name: 'agentPolicy.audit.verify',
    permission: 'settings-write',
    share: 'not-shared',
    params: null,
    handler: async () => agentPolicyService().audit.verify()
  })
]
