import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import './FlightRouteComponent.css'
import ErrorBoundaryComponent from '../ErrorBoundaryComponent'
import { useAirports } from '../../hooks/data/useAirports'
import { useTimeZones } from '../../hooks/data/useTimeZones'
import type { Airport } from '../../models/airport.model'
import type { TimeZone } from '../../models/timezone.model'
import { makeTimeZoneLookup } from '../../utils/time-zone-at'

// Loaded only when this page is opened: MapLibre is large
const FlightRouteGlobeComponent = lazy(() => import('./FlightRouteGlobeComponent'))

// Its code can fail to load, e.g. if a new version of the app has replaced it since the
// page was opened. Only a fresh page gets the new one
const globeFailed = (
  <div className="flight-route-failed" role="alert">
    <p>Sorry, the globe could not be loaded.</p>
    <Button variant="contained" size="small" onClick={() => window.location.reload()}>Reload the page</Button>
  </div>
)

const exampleSearch = '?from=LHR&to=HND'

function readCode(searchParams: URLSearchParams, name: string): string {
  return (searchParams.get(name) ?? '').trim().toUpperCase()
}

// In UTC, with or without the Z, so that nobody's own time zone changes it. Undefined
// if it isn't a time
function readTime(text: string): Date | undefined {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?Z?$/.test(text)) {
    return undefined
  }
  const time = new Date(text.endsWith('Z') ? text : `${text}Z`)
  return isNaN(time.getTime()) ? undefined : time
}

// By IATA code (LHR), the one users know, or else ICAO code (EGLL). They can't
// be mixed up: IATA codes have three letters and ICAO codes four
function findAirport(airports: Airport[] | null, code: string): Airport | undefined {
  return airports?.find((a) => a.iata === code) ?? airports?.find((a) => a.code === code)
}

// The flight in the url, e.g. ?from=LHR&to=HND, on the globe. It leaves now, or when the
// url says, e.g. &depart=2026-12-24T18:00Z. This is the only
// flight route component that reads the url, so the globe can be used elsewhere
export default function FlightRouteComponent() {
  const [searchParams] = useSearchParams()
  const fromCode = readCode(searchParams, 'from')
  const toCode = readCode(searchParams, 'to')
  const departText = readCode(searchParams, 'depart')
  const departsAt = useMemo(() => readTime(departText), [departText])

  const { getAll: getAllAirports } = useAirports()
  const [airports, setAirports] = useState<Airport[] | null>(null) // null until loaded
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    getAllAirports().then(setAirports).catch((e) => {
      console.error('Could not load the airports', e)
      setLoadFailed(true)
    })
  }, [getAllAirports])

  const from = findAirport(airports, fromCode)
  const to = findAirport(airports, toCode)

  // For local times. The globe does without if this fails
  const { getAll: getAllTimeZones } = useTimeZones()
  const [allTimeZones, setAllTimeZones] = useState<TimeZone[] | null>(null)

  useEffect(() => {
    getAllTimeZones().then(setAllTimeZones).catch((e) => console.error('Could not load the time zones', e))
  }, [getAllTimeZones])

  const timeZones = useMemo(() => {
    if (!airports || !allTimeZones || !from || !to) {
      return undefined
    }
    const at = makeTimeZoneLookup(airports, allTimeZones)
    return { from: { label: from.iata, timeZone: at(from) }, to: { label: to.iata, timeZone: at(to) }, at }
  }, [airports, allTimeZones, from, to])

  // What to tell the user if there is no route to show
  const findProblem = (): string | null => {
    if (fromCode === '' && toCode === '') return `No flight chosen. Add one to the address, e.g. ${exampleSearch}`
    if (fromCode === '' || toCode === '') return `The address needs both airports, e.g. ${exampleSearch}`
    if (departText !== '' && !departsAt) return 'The departure time should be in UTC, e.g. depart=2026-12-24T18:00Z'
    if (loadFailed) return 'Sorry, the airports could not be loaded'
    if (airports === null) return null
    if (!from) return `No airport found with the code ${fromCode}`
    if (!to) return `No airport found with the code ${toCode}`
    if (from === to) return 'The flight leaves from and arrives at the same airport'
    return null
  }
  const problem = findProblem()
  // Opening the page from the menu, with no flight yet, isn't a mistake
  const isError = problem !== null && (fromCode !== '' || toCode !== '')

  return (
    <div className="flight-route">
      <Typography className="flight-route-heading" color={isError ? 'error' : undefined}>
        {problem ?? (from && to ? `${from.name} (${from.iata}) to ${to.name} (${to.iata})` : 'Loading airports...')}
      </Typography>
      <ErrorBoundaryComponent fallback={globeFailed}>
        <Suspense fallback={<p>Loading globe...</p>}>
          {problem === null ? <FlightRouteGlobeComponent from={from} to={to} departsAt={departsAt} timeZones={timeZones} /> : <FlightRouteGlobeComponent />}
        </Suspense>
      </ErrorBoundaryComponent>
    </div>
  )
}
