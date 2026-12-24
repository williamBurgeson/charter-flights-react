import { useCallback, useEffect, useRef, useState } from 'react'
import { useDistanceCalculator } from '../../hooks/useDistanceCalculator'
import type { GeoPoint } from '../../models/geo-types'

// checking: finding out whether we may know where the user is, without asking
// offering: they haven't decided yet, so it's up to them
// locating: they said yes, and the browser is asking them or finding them
// settled: nothing more to wait for
export type OpeningStatus = 'checking' | 'offering' | 'locating' | 'settled'

const recentEnough = 10 * 60 * 1000 // for a position the browser already has, in milliseconds
const longestCheck = 2000 // before the globe opens without them
// Also covers the browser's own question, which a page can't close. An answer after
// this makes no difference to this visit
const longestWait = 10000

// Offered once per visit, rather than for every flight they look at
let wasSettled = false

async function readPermission(): Promise<PermissionState> {
  if (!('geolocation' in navigator)) {
    return 'denied'
  }
  try {
    return (await navigator.permissions.query({ name: 'geolocation' })).state
  } catch {
    return 'prompt' // an older browser that can't say
  }
}

// Where the user is, for the globe to open there. The browser only asks them
// if they accept our offer first
// known: their position, if they had already allowed it
export function useOpeningPosition() {
  const { getCurrrentLocation } = useDistanceCalculator()
  const [status, setStatus] = useState<OpeningStatus>('checking')
  const [known, setKnown] = useState<GeoPoint | null>(null)
  const isSettledRef = useRef(false)

  const settle = useCallback(() => {
    isSettledRef.current = true
    wasSettled = true
    setStatus('settled')
  }, [])

  useEffect(() => {
    let isCancelled = false
    async function check() {
      const permission = await readPermission()
      const position = permission === 'granted'
        ? await getCurrrentLocation({ timeoutMs: longestCheck, maximumAgeMs: recentEnough })
        : null
      if (isCancelled) {
        return
      }
      if (permission === 'prompt' && !wasSettled) {
        setStatus('offering')
      } else {
        setKnown(position)
        settle()
      }
    }
    check()
    return () => {
      isCancelled = true
    }
  }, [getCurrrentLocation, settle])

  // They accepted. visit: what to do with their position before settling, unless
  // they refused after all, took too long or have moved on
  const locate = async (visit: (position: GeoPoint) => Promise<void> | undefined) => {
    setStatus('locating')
    const position = await getCurrrentLocation({ timeoutMs: longestWait, maximumAgeMs: recentEnough })
    if (position !== null && !isSettledRef.current) {
      await visit(position)
    }
    settle()
  }

  return { status, known, locate, settle }
}
