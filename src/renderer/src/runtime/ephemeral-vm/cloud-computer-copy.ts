import type { Translate } from '@/i18n/use-translate'
import {
  CLOUD_COMPUTER_PROVIDER_METADATA,
  DEFAULT_CLOUD_COMPUTER_PROVIDER,
  cloudComputerSpecFor,
  type CloudComputerProvider,
  type CloudComputerSize,
  type CloudComputerStatus
} from '../../../../shared/cloud-computer/cloud-computer'

export function cloudComputerName(t: Translate): string {
  return t('cloudComputer.name', 'Cloud computer')
}

export function cloudComputerSizeSummary(
  t: Translate,
  size: CloudComputerSize,
  provider: CloudComputerProvider = DEFAULT_CLOUD_COMPUTER_PROVIDER
): string {
  const spec = cloudComputerSpecFor(provider, size)
  if (provider === 'instabox' && size === 'default') {
    return t(
      'cloudComputer.sizeSummaryFreeTier',
      '{{cores}} cores, {{memory}} GB · Free tier ($0/mo) or ${{price}}/hr',
      {
        cores: spec.vcpu,
        memory: spec.memoryGB,
        price: spec.dollarsPerHour
      }
    )
  }
  return t('cloudComputer.sizeSummary', '{{cores}} cores, {{memory}} GB, ${{price}} an hour', {
    cores: spec.vcpu,
    memory: spec.memoryGB,
    price: spec.dollarsPerHour
  })
}

export function cloudComputerDetail(t: Translate, status: CloudComputerStatus | null): string {
  if (!status) {
    return ''
  }
  const provider = status.provider ?? DEFAULT_CLOUD_COMPUTER_PROVIDER
  const meta = CLOUD_COMPUTER_PROVIDER_METADATA[provider]
  if (status.key === 'saved') {
    const balance = status.managedAccount
      ? ` · $${(status.managedAccount.balanceCents / 100).toFixed(2)}`
      : ''
    return `${meta.shortLabel}${balance} · ${cloudComputerSizeSummary(t, status.size, provider)}`
  }
  if (meta.managed) {
    return t('cloudComputer.managed.signInDetail', 'Sign in with GitHub · $5 free credits included')
  }
  return t('cloudComputer.needsProviderKey', 'Add a {{provider}} key to use one', {
    provider: meta.shortLabel
  })
}
