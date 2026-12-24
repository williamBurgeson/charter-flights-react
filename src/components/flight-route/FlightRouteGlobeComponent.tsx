import { useCallback, useMemo, useRef } from 'react'
import Button from '@mui/material/Button'
import useMediaQuery from '@mui/material/useMediaQuery'
import './FlightRouteGlobeComponent.css'
import type { GlobeModel } from '../globe-models'
import MapLibreGlobeHostComponent, { type GlobeHandle } from '../MapLibreGlobeHostComponent'
import FlightClocksComponent, { type FlightClock, type FlightClocksHandle, type FlightClocksReading } from './FlightClocksComponent'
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

const clockStep = 5 * 60 * 1000 // in milliseconds. Any less in flight and it's a blur

// The route between two places on the globe, or just the globe without them. The
// flight starts by itself, and clicking the globe replays it. Day and night
// are as they are at the time, moving on from departsAt to arrivesAt. timeZones: to show
// the time at both airports, at the plane and in UTC
export default function FlightRouteGlobeComponent({ from, to, departsAt, arrivesAt = departsAt, timeZones }: {
  from?: GeoPoint
  to?: GeoPoint
  departsAt: Date
  arrivesAt?: Date
  timeZones?: { from: FlightClock; to: FlightClock; at: (place: GeoPoint) => string }
}) {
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

  const clocksRef = useRef<FlightClocksHandle>(null)
  const sun = useMemo(() => placeUnderSun(departsAt), [departsAt])
  const timeDuring = (fraction: number): Date => (
    new Date(departsAt.getTime() + fraction * (arrivesAt.getTime() - departsAt.getTime()))
  )

  const readClocks = (time: Date, fraction: number): FlightClocksReading | undefined => (
    route && timeZones && {
      time,
      clocks: [
        timeZones.from,
        { label: 'Plane', timeZone: timeZones.at(placeAlong(route, fraction).position) },
        timeZones.to,
        { label: 'UTC', timeZone: 'UTC' },
      ],
    }
  )
  const initialReading = readClocks(departsAt, 0)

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
      const time = timeDuring(fraction)
      globeRef.current?.drawSun(placeUnderSun(time))
      const isInFlight = fraction > 0 && fraction < 1
      const reading = readClocks(
        isInFlight ? new Date(Math.floor(time.getTime() / clockStep) * clockStep) : time, fraction)
      if (reading) {
        clocksRef.current?.show(reading)
      }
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
      {initialReading &&
        <FlightClocksComponent key={`${timeZones?.from.label} ${timeZones?.to.label} ${departsAt.getTime()}`} ref={clocksRef}
          initialReading={initialReading} />
      }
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
