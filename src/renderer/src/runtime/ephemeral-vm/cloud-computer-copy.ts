import type { Translate } from '@/i18n/use-translate'
import {
  CLOUD_COMPUTER_SPECS,
  type CloudComputerSize,
  type CloudComputerStatus
} from '../../../../shared/cloud-computer/cloud-computer'

export function cloudComputerName(t: Translate): string {
  return t('cloudComputer.name', 'Cloud computer')
}

export function cloudComputerSizeSummary(t: Translate, size: CloudComputerSize): string {
  const spec = CLOUD_COMPUTER_SPECS[size]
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
  return status.key === 'saved'
    ? cloudComputerSizeSummary(t, status.size)
    : t('cloudComputer.needsKey', 'Add a Boat key to use one')
}
