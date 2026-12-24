import { useEffect, useRef, useState } from 'react'
import type { GeoPoint } from '../../models/geo-types'
import { animationSeconds, distanceFlown } from './route-progress'

export type FlightStatus = 'ready' | 'flying' | 'landed'

// Flies a route: calls onMove for every frame with how far along the plane is, from
// 0 to 1. Not through state, which would re-render the component every frame.
// beforeTakeOff: anything to wait for first
export function useFlightAnimation(
  route: GeoPoint[] | undefined,
  { beforeTakeOff, onMove }: { beforeTakeOff: () => Promise<void>; onMove: (fraction: number) => void },
) {
  const [status, setStatus] = useState<FlightStatus>('ready')
  const frameRef = useRef(0)
  const flightRef = useRef(0) // which flight this is, to tell if it was called off

  // Stop when leaving the page, and start afresh for a different route
  useEffect(() => () => {
    flightRef.current++
    cancelAnimationFrame(frameRef.current)
    setStatus('ready')
  }, [route])

  const start = async () => {
    if (route === undefined) {
      return
    }
    const flight = ++flightRef.current
    setStatus('flying')
    onMove(0)
    await beforeTakeOff()
    if (flight !== flightRef.current) {
      return
    }

    const milliseconds = animationSeconds(route) * 1000
    const startedAt = performance.now()
    const moveOn = (now: number) => {
      const time = Math.max(0, Math.min(1, (now - startedAt) / milliseconds))
      onMove(distanceFlown(time))
      if (time < 1) {
        frameRef.current = requestAnimationFrame(moveOn)
      } else {
        setStatus('landed')
      }
    }
    frameRef.current = requestAnimationFrame(moveOn)
  }

  return { status, start }
}
