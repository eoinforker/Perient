import { useCallback, useEffect, useState } from 'react'
import { Check, Cloud, Copy, Play, QrCode, RefreshCw, Square } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useMountedRef } from '@/hooks/useMountedRef'
import { useTranslate } from '@/i18n/use-translate'
import { encodePairingQrDataUrl } from '@/lib/remote-pairing/pairing-qr-data-url'
import { runWithCleanup } from '@/lib/run-with-cleanup'
import {
  copyClipboardText,
  formatBridgeError,
  getCerudenCloudApi,
  hasPerientBridge,
  type CerudenCloudProvider,
  type CerudenCloudSandbox,
  type CerudenCloudStatus
} from './ceruden-engine-bridge'
import { SettingsRow } from './form-controls/SettingsFormControls'
import { SettingsGroup, SettingsGroupSubsection } from './section-layout/SettingsGroup'

const CLOUD_PROFILES: readonly { readonly id: CerudenCloudProvider; readonly label: string }[] = [
  { id: 'cloudflare', label: 'Cloudflare' },
  { id: 'fly', label: 'Fly' },
  { id: 'byo-ssh', label: 'BYO-SSH' },
  { id: 'tailscale', label: 'Tailscale' }
]

function sandboxState(box: CerudenCloudSandbox): NonNullable<CerudenCloudSandbox['state']> {
  return box.state ?? box.status ?? 'stopped'
}

function sandboxBadgeVariant(
  state: NonNullable<CerudenCloudSandbox['state']>
): 'success' | 'warning' | 'destructive' | 'compactMuted' {
  if (state === 'running') {
    return 'success'
  }
  if (state === 'starting' || state === 'provisioning' || state === 'sleeping') {
    return 'warning'
  }
  if (state === 'error') {
    return 'destructive'
  }
  return 'compactMuted'
}

export function CerudenCloudSettingsPanel(): React.JSX.Element | null {
  const t = useTranslate()
  const mountedRef = useMountedRef()
  const bridgeAvailable = hasPerientBridge()
  const cloudApi = getCerudenCloudApi()

  const [status, setStatus] = useState<CerudenCloudStatus | null>(null)
  const [provider, setProvider] = useState<CerudenCloudProvider>('cloudflare')
  const [name, setName] = useState('ceruden-worker')
  const [repoUrl, setRepoUrl] = useState('')
  const [region, setRegion] = useState('lhr')
  const [busy, setBusy] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [qrVisibleId, setQrVisibleId] = useState<string | null>(null)
  const [qrUrls, setQrUrls] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!copiedId) {
      return
    }
    const timer = window.setTimeout(() => setCopiedId(null), 1600)
    return () => window.clearTimeout(timer)
  }, [copiedId])

  const refreshStatus = useCallback(async (): Promise<void> => {
    if (!cloudApi) {
      return
    }
    try {
      const next = await cloudApi.getStatus()
      if (mountedRef.current) {
        setStatus(next)
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(
          formatBridgeError(
            err,
            t('ceruden.settings.cloud.statusError', 'Could not read Ceruden Cloud status.')
          )
        )
      }
    }
  }, [cloudApi, mountedRef, t])

  useEffect(() => {
    void refreshStatus()
  }, [refreshStatus])

  const runCloudTask = useCallback(
    async (task: () => Promise<unknown>, fallbackError: string): Promise<void> => {
      if (!cloudApi || busy) {
        return
      }
      setBusy(true)
      setError(null)
      await runWithCleanup(
        async () => {
          try {
            await task()
            await refreshStatus()
          } catch (err) {
            if (mountedRef.current) {
              setError(formatBridgeError(err, fallbackError))
            }
          }
        },
        () => {
          if (mountedRef.current) {
            setBusy(false)
          }
        }
      )
    },
    [busy, cloudApi, mountedRef, refreshStatus]
  )

  const handleToggleQr = useCallback(
    async (sandbox: CerudenCloudSandbox): Promise<void> => {
      if (qrVisibleId === sandbox.id) {
        setQrVisibleId(null)
        return
      }
      setQrVisibleId(sandbox.id)
      if (!sandbox.pairingUri || qrUrls[sandbox.id] || sandbox.qrDataUrl) {
        return
      }
      const { qrDataUrl } = await encodePairingQrDataUrl(sandbox.pairingUri)
      if (mountedRef.current && qrDataUrl) {
        setQrUrls((curr) => ({ ...curr, [sandbox.id]: qrDataUrl }))
      }
    },
    [mountedRef, qrUrls, qrVisibleId]
  )

  if (!bridgeAvailable) {
    return null
  }

  const sandboxes = status?.sandboxes ?? []

  return (
    <SettingsGroup
      id="ceruden-cloud-sandboxes"
      title={t('ceruden.settings.cloud.title', 'Ceruden Cloud Sandboxes')}
      description={t(
        'ceruden.settings.cloud.description',
        'Laptop-closed agent and bot execution over end-to-end encrypted phone pairing.'
      )}
      action={
        <div className="flex items-center gap-1.5">
          <Badge variant={status?.ready ? 'success' : 'compactMuted'}>
            {status?.ready
              ? t('ceruden.settings.cloud.ready', 'Ready')
              : cloudApi
                ? t('ceruden.settings.cloud.idle', 'Idle')
                : t('ceruden.settings.bridgePending', 'Bridge pending')}
          </Badge>
          <Button
            type="button"
            variant="ghost-muted"
            size="icon-xs"
            disabled={!cloudApi || busy}
            aria-label={t('ceruden.settings.cloud.refresh', 'Refresh cloud sandboxes')}
            onClick={() => void refreshStatus()}
          >
            <RefreshCw />
          </Button>
        </div>
      }
    >
      <SettingsRow
        label={t('ceruden.settings.cloud.profileLabel', 'Execution profile')}
        description={t(
          'ceruden.settings.cloud.profileDescription',
          'Pick Cloudflare, Fly, BYO-SSH, or Tailscale to run agents while your laptop sleeps.'
        )}
        control={
          <div className="flex flex-wrap items-center gap-1">
            {CLOUD_PROFILES.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant={provider === item.id ? 'default' : 'outline'}
                size="xs-compact"
                onClick={() => setProvider(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>
        }
        note={
          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            <Input
              density="compact"
              value={name}
              aria-label={t('ceruden.settings.cloud.nameLabel', 'Sandbox name')}
              placeholder={t('ceruden.settings.cloud.namePlaceholder', 'Sandbox name')}
              onChange={(e) => setName(e.target.value)}
              className="w-36"
            />
            <Input
              variant="code"
              density="compact"
              value={repoUrl}
              aria-label={t('ceruden.settings.cloud.repoLabel', 'Repository URL')}
              placeholder={t('ceruden.settings.cloud.repoPlaceholder', 'Optional git repo URL')}
              onChange={(e) => setRepoUrl(e.target.value)}
              className="min-w-44 flex-1"
            />
            <Input
              variant="code"
              density="compact"
              value={region}
              aria-label={t('ceruden.settings.cloud.regionLabel', 'Region')}
              placeholder="lhr"
              onChange={(e) => setRegion(e.target.value)}
              className="w-20"
            />
            <Button
              type="button"
              size="xs"
              disabled={!cloudApi || !name.trim() || busy}
              onClick={() =>
                void runCloudTask(
                  () =>
                    cloudApi!.createSandbox({
                      name: name.trim(),
                      provider,
                      ...(repoUrl.trim() ? { repoUrl: repoUrl.trim() } : {}),
                      ...(region.trim() ? { region: region.trim() } : {})
                    }),
                  t('ceruden.settings.cloud.createError', 'Could not start cloud sandbox.')
                )
              }
            >
              <Play />
              <span>{t('ceruden.settings.cloud.start', 'Start sandbox')}</span>
            </Button>
          </div>
        }
      />

      <SettingsGroupSubsection
        title={t('ceruden.settings.cloud.activeListTitle', 'Active sandboxes')}
        description={t(
          'ceruden.settings.cloud.activeListDescription',
          'Scan or copy the E2EE pairing URI to steer running sandboxes from your phone.'
        )}
      >
        {sandboxes.length === 0 ? (
          <p className="pb-4 text-xs text-muted-foreground">
            {t('ceruden.settings.cloud.empty', 'No cloud sandboxes running.')}
          </p>
        ) : (
          <ul className="mb-4 divide-y divide-border rounded-lg border border-border bg-background/60">
            {sandboxes.map((box) => {
              const qrSrc = box.qrDataUrl ?? qrUrls[box.id]
              const boxState = sandboxState(box)
              return (
                <li key={box.id} className="space-y-2 px-3 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Cloud className="size-3.5 shrink-0 text-primary" />
                      <span className="truncate text-xs font-medium text-foreground">
                        {box.name}
                      </span>
                      <Badge variant="compactOutline">{box.provider}</Badge>
                      {box.region ? <Badge variant="compactSubtle">{box.region}</Badge> : null}
                      <Badge variant={sandboxBadgeVariant(boxState)}>{boxState}</Badge>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {box.pairingUri ? (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs-compact"
                            onClick={() => void handleToggleQr(box)}
                          >
                            <QrCode />
                            <span>{t('ceruden.settings.cloud.qr', 'QR')}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs-compact"
                            onClick={() =>
                              void copyClipboardText(box.pairingUri!).then(
                                (ok) => ok && mountedRef.current && setCopiedId(box.id)
                              )
                            }
                          >
                            {copiedId === box.id ? <Check /> : <Copy />}
                            <span>
                              {copiedId === box.id
                                ? t('ceruden.common.copied', 'Copied')
                                : t('ceruden.settings.cloud.copyPairing', 'Copy pairing URI')}
                            </span>
                          </Button>
                        </>
                      ) : null}
                      {boxState !== 'stopped' ? (
                        <Button
                          type="button"
                          variant="ghost-destructive"
                          size="xs-compact"
                          disabled={busy}
                          onClick={() =>
                            void runCloudTask(
                              () => cloudApi!.stopSandbox(box.id),
                              t('ceruden.settings.cloud.stopError', 'Could not stop cloud sandbox.')
                            )
                          }
                        >
                          <Square />
                          <span>{t('ceruden.settings.cloud.stop', 'Stop')}</span>
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  {box.pairingUri ? (
                    <code className="block truncate rounded bg-muted/40 px-2 py-1 font-mono text-3xs text-muted-foreground select-all">
                      {box.pairingUri}
                    </code>
                  ) : null}
                  {qrVisibleId === box.id && qrSrc ? (
                    <div className="inline-flex rounded-lg border border-border bg-background p-2">
                      <img
                        src={qrSrc}
                        alt={t('ceruden.settings.cloud.qrAlt', 'Phone pairing QR for {{name}}', {
                          name: box.name
                        })}
                        className="size-36"
                      />
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </SettingsGroupSubsection>

      {error || status?.error ? (
        <p role="alert" className="pb-3 text-xs text-destructive">
          {error ?? status?.error}
        </p>
      ) : null}
    </SettingsGroup>
  )
}
