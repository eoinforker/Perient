import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ServerResponse } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { gateRelayToolCalls } from '../bots/tool-relay/bot-tool-relay-policy-gate'
import { AgentApprovals } from './agent-approvals'
import { AgentAuditLog } from './agent-audit-log'
import { AgentPolicyService } from './agent-policy-service'
import { AgentPolicyStore } from './agent-policy-store'

const dirs: string[] = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function service(): { svc: AgentPolicyService; dir: string } {
  const dir = mkdtempSync(join(tmpdir(), 'agent-policy-'))
  dirs.push(dir)
  const at = () => dir
  return {
    dir,
    svc: new AgentPolicyService(
      new AgentPolicyStore(at),
      new AgentApprovals(at),
      new AgentAuditLog(at)
    )
  }
}

function fakeResponse(): ServerResponse & { status: number; sent: string } {
  const res = { status: 0, sent: '' } as ServerResponse & { status: number; sent: string }
  res.writeHead = ((status: number) => {
    res.status = status
    return res
  }) as ServerResponse['writeHead']
  res.end = ((chunk?: string) => {
    res.sent = chunk ?? ''
    return res
  }) as ServerResponse['end']
  return res
}

const callBody = (name: string, args: unknown, id = 1) =>
  Buffer.from(
    JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } })
  )

describe('agent approval policy at the relay', () => {
  it('lets everything through and records nothing while the policy is off', async () => {
    const { svc, dir } = service()
    const res = fakeResponse()
    const base = { agentId: 'bot-a', integration: 'notion' }
    const check = (c: Parameters<AgentPolicyService['checkToolCall']>[0]) => svc.checkToolCall(c)
    expect(await gateRelayToolCalls(callBody('delete_page', { id: 1 }), res, base, check)).toBe(
      false
    )
    expect(() => readFileSync(join(dir, 'audit.jsonl'), 'utf8')).toThrow()
  })

  it('holds a write, runs it once after approval, blocks denials, and keeps an intact chain', async () => {
    const { svc, dir } = service()
    writeFileSync(
      join(dir, 'policy.json'),
      JSON.stringify({
        enabled: true,
        rules: [{ id: 'no-drops', action: 'drop_table', effect: 'deny' }]
      })
    )
    const base = { agentId: 'bot-a', integration: 'db' }
    const check = (c: Parameters<AgentPolicyService['checkToolCall']>[0]) => svc.checkToolCall(c)

    const read = fakeResponse()
    expect(await gateRelayToolCalls(callBody('list_tables', {}), read, base, check)).toBe(false)

    const held = fakeResponse()
    expect(await gateRelayToolCalls(callBody('create_row', { v: 1 }, 7), held, base, check)).toBe(
      true
    )
    const heldError = JSON.parse(held.sent) as {
      id: number
      error: { data: { approvalId: string } }
    }
    expect(heldError.id).toBe(7)

    await svc.approve(heldError.error.data.approvalId, 'once')
    expect(
      await gateRelayToolCalls(callBody('create_row', { v: 1 }), fakeResponse(), base, check)
    ).toBe(false)
    // The pass is spent: the same call asks again, and a different call never rode on it.
    expect(
      await gateRelayToolCalls(callBody('create_row', { v: 1 }), fakeResponse(), base, check)
    ).toBe(true)

    const denied = fakeResponse()
    expect(await gateRelayToolCalls(callBody('drop_table', {}), denied, base, check)).toBe(true)
    expect(denied.sent).toContain('Blocked by your approval policy')

    const audit = await svc.audit.verify()
    expect(audit).toMatchObject({ ok: true, brokenAt: null })
    expect(audit.entries).toBeGreaterThanOrEqual(5)
    expect(readFileSync(join(dir, 'audit.jsonl'), 'utf8')).not.toContain('"v":1')

    const lines = readFileSync(join(dir, 'audit.jsonl'), 'utf8').trim().split('\n')
    lines[1] = lines[1]!
      .replace('"forwarded"', '"blocked"')
      .replace('"held-for-approval"', '"forwarded"')
    writeFileSync(join(dir, 'audit.jsonl'), `${lines.join('\n')}\n`)
    expect((await new AgentAuditLog(() => dir).verify()).ok).toBe(false)
  })
})
