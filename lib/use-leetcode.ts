'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { LeetCodeApiResponse, LeetCodeDashboardData } from '@/lib/leetcode'

const REVALIDATE_INTERVAL_MS = 60_000

export interface UseLeetCodeResult {
  data: LeetCodeDashboardData | null
  isLoading: boolean
  isSyncing: boolean
  error: string | null
  lastUpdatedAt: string | null
  refresh: () => Promise<void>
}

export function useLeetCodeStats(): UseLeetCodeResult {
  const [data, setData] = useState<LeetCodeDashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSyncing, setIsSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null)
  const inFlightRef = useRef(false)

  const fetchStats = useCallback(async (isBackground: boolean) => {
    if (inFlightRef.current) return
    inFlightRef.current = true

    if (isBackground) {
      setIsSyncing(true)
    } else {
      setIsLoading(true)
    }

    try {
      const res = await fetch('/api/leetcode', { cache: 'no-store' })
      const payload = (await res.json()) as LeetCodeApiResponse

      if (!res.ok || !payload.ok || !payload.data) {
        throw new Error(payload.error || `HTTP ${res.status}`)
      }

      setData(payload.data)
      setLastUpdatedAt(payload.data.fetchedAt)
      setError(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sync LeetCode telemetry.'
      setError(message)
      // Preserve last successfully retrieved statistics on subsequent failure
    } finally {
      inFlightRef.current = false
      setIsLoading(false)
      setIsSyncing(false)
    }
  }, [])

  useEffect(() => {
    void fetchStats(false)

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchStats(true)
      }
    }, REVALIDATE_INTERVAL_MS)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [fetchStats])

  const refresh = useCallback(() => fetchStats(true), [fetchStats])

  return { data, isLoading, isSyncing, error, lastUpdatedAt, refresh }
}
