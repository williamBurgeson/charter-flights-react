import { useCallback, useMemo, useRef } from 'react'
import Button from '@mui/material/Button'
import './FlightRouteGlobeComponent.css'
import type { GlobeModel } from '../globe-models'
import MapLibreGlobeHostComponent, { type GlobeHandle } from '../MapLibreGlobeHostComponent'
import { flightViews, viewDuring } from './flight-view'
import { placeAlong } from './route-progress'
import { useFlightAnimation, type FlightStatus } from './useFlightAnimation'
import type { GeoPoint } from '../../models/geo-types'
import { greatCirclePath } from '../../utils/great-circle'
import planeUrl from '../../assets/models/plane.glb?url'

// Same default as the From Point tab
const defaultCenter: GeoPoint = { lat_decimal: 50, lon_decimal: 0 }

// The route's glow, like a light saber
const routeLook = { color: '#39ffd0', width: 2, glow: true }

const planeSize = 34 // from nose to tail, in pixels

const buttonLabels: Record<FlightStatus, string> = {
  ready: 'Start flight',
  flying: 'In flight',
  landed: 'Replay',
}

// The route between two places on the globe, or just the globe without them
export default function FlightRouteGlobeComponent({ from, to }: { from?: GeoPoint; to?: GeoPoint }) {
  const globeRef = useRef<GlobeHandle>(null)
  const route = useMemo(() => (from && to ? greatCirclePath(from, to) : undefined), [from, to])
  const lines = useMemo(() => (route ? [{ points: route, ...routeLook }] : undefined), [route])
  const views = useMemo(() => (route ? flightViews(route) : undefined), [route])

  const planeAt = useCallback((fraction: number): GlobeModel[] => {
    if (!route) {
      return []
    }
    const { position, heading } = placeAlong(route, fraction)
    return [{ url: planeUrl, position, rotation: heading, size: planeSize }]
  }, [route])

  // Waiting at the departure airport until the flight starts
  const models = useMemo(() => planeAt(0), [planeAt])

  // The globe turns with the plane, until the user takes hold of it
  const isFollowingRef = useRef(true)
  const stopFollowing = useCallback(() => {
    isFollowingRef.current = false
  }, [])

  const { status, start } = useFlightAnimation(route, {
    beforeTakeOff: async () => {
      isFollowingRef.current = true
      if (views) {
        await globeRef.current?.glideTo(views.start)
      }
    },
    onMove: (fraction) => {
      globeRef.current?.drawModels(planeAt(fraction))
      if (views && fraction > 0 && isFollowingRef.current) {
        globeRef.current?.jumpTo(viewDuring(views, fraction))
      }
    },
  })

  return (
    <>
      <MapLibreGlobeHostComponent ref={globeRef} initialCenter={defaultCenter} view={views?.start} lines={lines} models={models}
        onUserMove={stopFollowing} />
      {route &&
        <div className="flight-route-actions">
          <Button variant="contained" size="small" disabled={status === 'flying'} onClick={start}>{buttonLabels[status]}</Button>
        </div>
      }
    </>
  )
}
