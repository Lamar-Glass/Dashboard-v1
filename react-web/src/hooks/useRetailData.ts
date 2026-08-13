import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchTransactions, type LoadResult, type Row } from '../lib/data'

export interface RetailDataState {
  rows: Row[]
  lastUpdated: Date | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

/**
 * Owns the dataset lifecycle: fetch on mount, re-fetch on an interval
 * (ms), manual refresh, and a last-updated timestamp.
 */
export function useRetailData(intervalMs: number): RetailDataState {
  const [state, setState] = useState<{
    result: LoadResult | null
    lastUpdated: Date | null
    loading: boolean
    error: string | null
  }>({ result: null, lastUpdated: null, loading: true, error: null })

  const active = useRef(true)

  const load = useCallback(async () => {
    try {
      const result = await fetchTransactions()
      if (!active.current) return
      setState({ result, lastUpdated: new Date(), loading: false, error: null })
    } catch (err) {
      if (!active.current) return
      setState((s) => ({
        ...s,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to load data',
      }))
    }
  }, [])

  useEffect(() => {
    active.current = true
    void load()
    const id = intervalMs > 0 ? setInterval(() => void load(), intervalMs) : undefined
    return () => {
      active.current = false
      if (id) clearInterval(id)
    }
  }, [load, intervalMs])

  const refresh = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }))
    await load()
  }, [load])

  return useMemo(
    () => ({
      rows: state.result?.rows ?? [],
      lastUpdated: state.lastUpdated,
      loading: state.loading,
      error: state.error,
      refresh,
    }),
    [state, refresh],
  )
}
