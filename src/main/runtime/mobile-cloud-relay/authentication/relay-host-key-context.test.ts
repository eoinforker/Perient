import { createHash, createHmac, randomBytes } from 'node:crypto'
import nacl from 'tweetnacl'
import { describe, expect, it } from 'vitest'
import {
  buildPushHostChallengePlaintext,
  buildPushHostProofMacInput,
  buildPushHostProofTranscript
} from '../../../../../cloud/packages/push-contract/src/push-host-proof-transcript'
import { deriveRelayHostId } from '../director/relay-http-client'
import {
  createHostKeyRelayAuthReader,
  hostKeyRelayIdentity,
  RelayHostKeyAuthError
} from './relay-host-key-context'

const ORIGIN = 'https://relay-director.example.test'

function keypair() {
  const pair = nacl.box.keyPair()
  return { ...pair, publicKeyB64: Buffer.from(pair.publicKey).toString('base64') }
}

// A minimal relay token service: issues a real sealed challenge and checks the ack.
function fakeRelay(options: { origin?: string; sessionStatus?: number } = {}) {
  const calls: string[] = []
  let expected: { challengeId: string; ack: Buffer } | null = null
  const fetchImpl: typeof globalThis.fetch = async (input, init) => {
    const url = String(input)
    calls.push(new URL(url).pathname)
    const body = JSON.parse(String(init?.body))
    if (url.endsWith('/v1/host/challenge')) {
      const hostPublicKey = new Uint8Array(Buffer.from(body.hostPublicKeyB64, 'base64'))
      const ephemeral = nacl.box.keyPair()
      const nonce = new Uint8Array(randomBytes(24))
      const secret = new Uint8Array(randomBytes(32))
      const challengeId = randomBytes(8).toString('hex')
      const issuedAt = Date.now()
      const transcript = buildPushHostProofTranscript({
        gatewayOrigin: options.origin ?? ORIGIN,
        gatewayEphemeralPublicKey: ephemeral.publicKey,
        challengeNonce: nonce,
        challengeId,
        issuedAt,
        expiresAt: issuedAt + 10_000,
        hostFingerprint: deriveRelayHostId(hostPublicKey),
        hostPublicKey
      })
      expected = {
        challengeId,
        ack: createHmac('sha256', secret).update(buildPushHostProofMacInput(transcript)).digest()
      }
      return Response.json({
        challengeId,
        gatewayEphemeralPublicKeyB64: Buffer.from(ephemeral.publicKey).toString('base64'),
        nonceB64: Buffer.from(nonce).toString('base64'),
        ciphertextB64: Buffer.from(
          nacl.box(
            buildPushHostChallengePlaintext(transcript, secret),
            nonce,
            hostPublicKey,
            ephemeral.secretKey
          )
        ).toString('base64'),
        expiresAt: issuedAt + 10_000,
        challengeState: 'sealed'
      })
    }
    if (url.endsWith('/v1/host/session')) {
      if (options.sessionStatus) {
        return new Response(null, { status: options.sessionStatus })
      }
      const ok =
        expected !== null &&
        expected.challengeId === body.challengeId &&
        Buffer.from(body.proofB64, 'base64').equals(expected.ack) &&
        body.challengeState === 'sealed'
      if (!ok) {
        return new Response(null, { status: 401 })
      }
      return Response.json({
        sessionToken: `session-${calls.length}`,
        expiresAt: Date.now() + 10 * 60_000,
        hostFingerprint: createHash('sha256').digest('base64url').slice(0, 16)
      })
    }
    return new Response(null, { status: 404 })
  }
  return { fetchImpl, calls }
}

describe('account-free relay auth', () => {
  it('proves the host key and returns an entitled context keyed to the host', async () => {
    const pair = keypair()
    const relay = fakeRelay()
    const read = createHostKeyRelayAuthReader({
      relayOrigin: ORIGIN,
      keypair: pair,
      fetch: relay.fetchImpl
    })
    const context = await read()
    expect(context.relayEntitled).toBe(true)
    expect(context.accessToken).toMatch(/^session-/)
    expect(context.identity).toEqual({
      userId: `host-${deriveRelayHostId(pair.publicKey)}`,
      profileId: 'default',
      organizationId: ''
    })
    expect(hostKeyRelayIdentity(pair.publicKey)).toEqual(context.identity)
  })

  it('reuses a live session and shares one proof between concurrent reads', async () => {
    const relay = fakeRelay()
    const read = createHostKeyRelayAuthReader({
      relayOrigin: ORIGIN,
      keypair: keypair(),
      fetch: relay.fetchImpl
    })
    const [a, b] = await Promise.all([read(), read()])
    await read()
    expect(a.accessToken).toBe(b.accessToken)
    expect(relay.calls).toEqual(['/v1/host/challenge', '/v1/host/session'])
  })

  it('refuses to answer a challenge bound to another origin', async () => {
    const relay = fakeRelay({ origin: 'https://elsewhere.example.test' })
    const read = createHostKeyRelayAuthReader({
      relayOrigin: ORIGIN,
      keypair: keypair(),
      fetch: relay.fetchImpl
    })
    await expect(read()).rejects.toMatchObject({ step: 'proof' })
    expect(relay.calls).toEqual(['/v1/host/challenge'])
  })

  it('throws (never null) when the relay refuses, so the coordinator retries', async () => {
    const relay = fakeRelay({ sessionStatus: 503 })
    const read = createHostKeyRelayAuthReader({
      relayOrigin: ORIGIN,
      keypair: keypair(),
      fetch: relay.fetchImpl
    })
    await expect(read()).rejects.toBeInstanceOf(RelayHostKeyAuthError)
  })
})
