import { useCallback, useMemo, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import useMediaQuery from '@mui/material/useMediaQuery'
import './FlightRouteGlobeComponent.css'
import type { GlobeModel } from '../globe-models'
import MapLibreGlobeHostComponent, { type GlobeHandle } from '../MapLibreGlobeHostComponent'
import { flightViews, viewDuring } from './flight-view'
import LocationOfferComponent from './LocationOfferComponent'
import { placeAlong } from './route-progress'
import { useFlightAnimation } from './useFlightAnimation'
import { useOpeningPosition } from './useOpeningPosition'
import type { GeoPoint } from '../../models/geo-types'
import { greatCirclePath } from '../../utils/great-circle'
import { placeUnderSun } from '../../utils/sun-position'
import planeUrl from '../../assets/models/plane.glb?url'

// Where the globe opens if we don't know where the user is. Same as the From Point tab
const defaultCenter: GeoPoint = { lat_decimal: 50, lon_decimal: 0 }

// The route's glow, like a light saber
const routeLook = { color: '#39ffd0', width: 2, glow: true }

const planeSize = 34 // from nose to tail, in pixels

// The route between two places on the globe, or just the globe without them. The
// flight starts by itself, and clicking the globe replays it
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

  // Day and night as they are now
  const [sun] = useState(() => placeUnderSun(new Date()))

  // The globe opens where the user is, if we may know, before going to the departure airport
  const { status: openingStatus, known: knownPosition, locate, settle } = useOpeningPosition()
  const isOffering = openingStatus === 'offering' || openingStatus === 'locating'
  const startFromUser = () => locate((position) => globeRef.current?.glideTo({ center: position, radius: 90 }))

  // The globe turns with the plane, until the user takes hold of it
  const isFollowingRef = useRef(true)
  const handleUserMove = useCallback(() => {
    // While we wait for an answer, they can look around without missing the flight
    if (!isOffering) {
      isFollowingRef.current = false
    }
  }, [isOffering])

  // Not by itself if their device is set to reduce motion
  const prefersStillness = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true })

  const { status, start } = useFlightAnimation(route, {
    startsItself: openingStatus === 'settled' && !prefersStillness,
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

  const canStart = route !== undefined && openingStatus === 'settled' &&
    (status === 'landed' || (status === 'ready' && prefersStillness))
  const handleClick = () => {
    if (canStart) {
      start()
    }
  }

  if (openingStatus === 'checking') {
    return <p>Loading globe...</p>
  }

  return (
    <>
      <div className="flight-route-globe">
        <MapLibreGlobeHostComponent ref={globeRef} initialCenter={knownPosition ?? defaultCenter}
          lines={lines} models={models} sun={sun} onUserMove={handleUserMove} onClick={handleClick} />
        {route && isOffering &&
          <LocationOfferComponent isLocating={openingStatus === 'locating'} onAccept={startFromUser} onDismiss={settle} />
        }
      </div>
      {route &&
        <div className="flight-route-actions">
          {/* A button too, for keyboards. Keeps its space while hidden, so nothing moves */}
          <Button className="flight-route-hint" size="small" onClick={handleClick}
            style={{ visibility: canStart ? 'visible' : 'hidden' }}>
            Click the globe to {status === 'landed' ? 'replay' : 'start'}
          </Button>
        </div>
      }
    </>
  )
}
