import { useEffect, useRef, useState } from 'react'
import type { GeoPoint } from '../../models/geo-types'
import { animationSeconds, distanceFlown } from './route-progress'

export type FlightStatus = 'ready' | 'flying' | 'landed'

// Flies a route: calls onMove for every frame with how far along the plane is, from
// 0 to 1. Not through state, which would re-render the component every frame
export function useFlightAnimation(route: GeoPoint[] | undefined, onMove: (fraction: number) => void) {
  const [status, setStatus] = useState<FlightStatus>('ready')
  const frameRef = useRef(0)

  // Stop when leaving the page, and start afresh for a different route
  useEffect(() => () => {
    cancelAnimationFrame(frameRef.current)
    setStatus('ready')
  }, [route])

  const start = () => {
    if (route === undefined) {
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
    cancelAnimationFrame(frameRef.current)
    frameRef.current = requestAnimationFrame(moveOn)
    setStatus('flying')
  }

  return { status, start }
}
