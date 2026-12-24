import React, { useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useConfirmationDialog } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { runSleepWorktrees } from '@/components/sidebar/workspace-actions/sleep/sleep-worktree-flow'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { cloudComputerName } from '@/runtime/ephemeral-vm/cloud-computer-copy'
import { ephemeralVmErrorText } from '@/runtime/ephemeral-vm/ephemeral-vm-error-copy'
import {
  DEFAULT_CLOUD_COMPUTER_PROVIDER,
  cloudComputerSpecFor,
  type CloudComputer,
  type CloudComputerActionResult,
  type CloudComputerList
} from '../../../../../../shared/cloud-computer/cloud-computer'
import { SettingsGroup } from '../../section-layout/SettingsGroup'
import { CloudComputerRow } from './CloudComputerRow'

function summary(list: CloudComputerList, t: Translate): string {
  if (list.failure) {
    return ephemeralVmErrorText(list.failure)
  }
  const on = list.computers.filter(({ state }) => state === 'on')
  if (list.computers.some(({ state }) => state === 'unknown')) {
    return t(
      'cloudComputer.list.unchecked',
      'Add your Boat key to check these. Any that are on still cost money.'
    )
  }
  if (list.computers.some(({ state }) => state === 'gone')) {
    return t(
      'cloudComputer.list.missing',
      'Some aren’t on this Boat account. If you changed accounts, they may still cost money on the old one.'
    )
  }
  if (on.length === 0) {
    return t('cloudComputer.list.noneOn', 'None are on, so nothing is adding up right now.')
  }
  const hourly = on.reduce(
    (sum, { size, provider }) =>
      sum +
      (size
        ? Number(
            cloudComputerSpecFor(provider ?? DEFAULT_CLOUD_COMPUTER_PROVIDER, size).dollarsPerHour
          )
        : 0),
    0
  )
  return t('cloudComputer.list.on', '{{count}} on, using ${{price}} of Boat time an hour.', {
    count: on.length,
    price: hourly.toFixed(3)
  })
}

async function report(call: Promise<CloudComputerActionResult>): Promise<void> {
  const result = await call
  if (!result.ok) {
    toast.error(ephemeralVmErrorText(result))
  }
}

/** Every computer Ceruden started across configured cloud providers, including ones no workspace uses. */
export function CloudComputerListGroup({
  list,
  loading,
  refresh
}: {
  list: CloudComputerList
  loading: boolean
  refresh: () => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const confirm = useConfirmationDialog()
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const run = async (computer: CloudComputer, act: () => Promise<unknown>): Promise<void> => {
    setBusyKey(keyOf(computer))
    try {
      await act()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error))
    }
    await refresh()
    setBusyKey(null)
  }
  const sleep = (computer: CloudComputer): Promise<void> =>
    run(computer, async () => {
      if (computer.workspaceId) {
        await runSleepWorktrees([computer.workspaceId])
      } else if (computer.machineId) {
        await report(
          window.api.cloudComputer.sleep({
            machineId: computer.machineId,
            provider: computer.provider
          })
        )
      }
    })
  const remove = async (computer: CloudComputer): Promise<void> => {
    const name = computer.name || cloudComputerName(t)
    const confirmed = await confirm({
      title: t('cloudComputer.list.deleteTitle', 'Delete “{{name}}”?', { name }),
      description: computer.fromElsewhere
        ? t(
            'cloudComputer.list.deleteElsewhere',
            'Another computer started this one and may still be using it. This deletes it and every file on it.'
          )
        : t(
            'cloudComputer.list.deleteDescription',
            'This deletes the computer and every file on it. Push anything you want to keep first.'
          ),
      confirmLabel: t('cloudComputer.list.delete', 'Delete'),
      confirmVariant: 'destructive'
    })
    if (!confirmed) {
      return
    }
    await run(computer, async () => {
      if (computer.runtimeId) {
        await window.api.ephemeralVm.cleanup({ runtimeId: computer.runtimeId })
      } else if (computer.machineId) {
        await report(
          window.api.cloudComputer.remove({
            machineId: computer.machineId,
            provider: computer.provider
          })
        )
      }
    })
  }
  const forget = async (computer: CloudComputer): Promise<void> => {
    const { runtimeId } = computer
    const confirmed =
      runtimeId !== null &&
      (await confirm({
        title: t('cloudComputer.list.forgetTitle', 'Stop tracking this computer?'),
        description: t(
          'cloudComputer.list.forgetDescription',
          'Ceruden can’t reach its Boat account. If it still exists it keeps costing money there until you delete it at boat.dev.'
        ),
        confirmLabel: t('cloudComputer.list.forget', 'Remove from list'),
        confirmVariant: 'destructive'
      }))
    if (confirmed) {
      await run(computer, () => window.api.cloudComputer.forget({ runtimeId }))
    }
  }
  return (
    <SettingsGroup
      title={t('cloudComputer.list.title', 'Your cloud computers')}
      description={summary(list, t)}
      action={
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={t('cloudComputer.list.refresh', 'Check again')}
              disabled={loading}
              onClick={() => void refresh()}
            >
              {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={4}>
            {t('cloudComputer.list.refresh', 'Check again')}
          </TooltipContent>
        </Tooltip>
      }
    >
      {list.computers.length === 0 ? (
        <p data-settings-row="" className="py-4 text-xs text-muted-foreground">
          {t(
            'cloudComputer.list.empty',
            'None yet. To start one, create a workspace and choose Cloud computer under Run on.'
          )}
        </p>
      ) : (
        list.computers.map((computer) => (
          <CloudComputerRow
            key={keyOf(computer)}
            computer={computer}
            busy={busyKey === keyOf(computer)}
            onSleep={() => void sleep(computer)}
            onDelete={() => void remove(computer)}
            onForget={() => void forget(computer)}
          />
        ))
      )}
    </SettingsGroup>
  )
}

function keyOf(computer: CloudComputer): string {
  return computer.runtimeId ?? computer.machineId ?? ''
}
