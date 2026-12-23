import { useCallback, useEffect, useState } from 'react'
import { useMountedRef } from '@/hooks/useMountedRef'
import type { CloudComputerList } from '../../../../shared/cloud-computer/cloud-computer'

const CHANGING_POLL_MS = 4_000
const IDLE_POLL_MS = 60_000

async function fetchCloudComputers(): Promise<
  CloudComputerList | { computers: null; failure: CloudComputerList['failure'] }
> {
  try {
    return await window.api.cloudComputer.list()
  } catch (error) {
    return {
      computers: null,
      failure: { error: error instanceof Error ? error.message : String(error) }
    }
  }
}

/** What the user's Boat account is running for Ceruden, kept fresh while shown. */
export function useCloudComputers(): {
  list: CloudComputerList | null
  loading: boolean
  refresh: () => Promise<void>
} {
  const [list, setList] = useState<CloudComputerList | null>(null)
  const [loading, setLoading] = useState(false)
  const mountedRef = useMountedRef()
  const refresh = useCallback(async (): Promise<void> => {
    setLoading(true)
    const next = await fetchCloudComputers()
    if (!mountedRef.current) {
      return
    }
    setList((current) => ({
      computers: next.computers ?? current?.computers ?? [],
      failure: next.failure
    }))
    setLoading(false)
  }, [mountedRef])
  useEffect(() => {
    void refresh()
    return window.api.ephemeralVm.onRuntimesChanged(() => void refresh())
  }, [refresh])
  useEffect(() => {
    if (!list) {
      return
    }
    const changing = list.computers.some(({ state }) =>
      ['starting', 'stopping', 'deleting'].includes(state)
    )
    const timer = setTimeout(() => void refresh(), changing ? CHANGING_POLL_MS : IDLE_POLL_MS)
    return () => clearTimeout(timer)
  }, [list, refresh])
  return { list, loading, refresh }
}
