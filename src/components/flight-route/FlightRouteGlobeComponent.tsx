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
import { useDistanceCalculator } from '../../hooks/useDistanceCalculator'
import { useFlightTimeCalculator } from '../../hooks/useFlightTimeCalculator'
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
// flight starts by itself, and clicking the globe replays it. departsAt: for day and
// night to be as they are then, or as they are now without it. timeZones: to
// show the time at both airports, at the plane and in UTC
export default function FlightRouteGlobeComponent({ from, to, departsAt, timeZones }: {
  from?: GeoPoint
  to?: GeoPoint
  departsAt?: Date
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

  // The time, for the clocks and day and night: when it leaves, moving on as it flies
  const { calculateDistance } = useDistanceCalculator()
  const { getArrivalTime } = useFlightTimeCalculator()
  const takeOffRef = useRef(new Date(0))
  const clocksRef = useRef<FlightClocksHandle>(null)
  const initialTime = useMemo(() => departsAt ?? new Date(), [departsAt])
  const sun = useMemo(() => placeUnderSun(initialTime), [initialTime])
  const timeDuring = (fraction: number): Date => {
    const takeOff = takeOffRef.current
    const landing = from && to ? getArrivalTime(takeOff, calculateDistance(from, to)) : takeOff
    return new Date(takeOff.getTime() + fraction * (landing.getTime() - takeOff.getTime()))
  }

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
  const initialReading = readClocks(initialTime, 0)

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
      if (fraction === 0) {
        takeOffRef.current = departsAt ?? new Date()
      }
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
        <FlightClocksComponent key={`${timeZones?.from.label} ${timeZones?.to.label} ${initialTime.getTime()}`} ref={clocksRef}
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
