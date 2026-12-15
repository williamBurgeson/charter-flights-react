import { useState, useRef, useCallback, useMemo, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import LeafletMapHostComponent, { type MapBoundsPayload, type MarkerSelectPayload } from '../LeafletMapHostComponent'
import { useContinentSearch } from '../../hooks/useContinentSearch'
import type { Continent } from '../../models/continent.model'
import type { GeoPoint, GeoRegion } from '../../models/geo-types'
import { useAirportSearch } from '../../hooks/useAirportSearch'
import { useAirports } from '../../hooks/data/useAirports'
import type { Airport } from '../../models/airport.model'
import type { AirportSearchParams } from '../../hooks/useAirportSearch'
import type { ContinentCode } from '../../models/continent.model'
import { readNumber, toQueryString } from '../../utils/query-string-utils'
import { currentPageVisitState } from '../../utils/page-visit'

// Zoom used when the query string gives a centre but no zoom: roughly country
// or region level, rather than the map host's whole-world default
const defaultZoomWithCenter = 6

// The map view requested in the query string (?lat=&lon=&zoom=); null for
// anything missing, so the map host falls back to its defaults. A centre needs
// both lat and lon; with only one of them, neither is used.
function readMapViewFromQueryString(searchParams: URLSearchParams) {
  const lat = readNumber(searchParams, 'lat')
  const lon = readNumber(searchParams, 'lon')
  const zoom = readNumber(searchParams, 'zoom')

  if (lat === null || lon === null) {
    return { center: null, zoom }
  }

  const center: GeoPoint = { lat_decimal: lat, lon_decimal: lon }
  return { center, zoom: zoom ?? defaultZoomWithCenter }
}

// The given query string with the map view written into it (lat/lon rounded
// to 4 decimal places, about 10m); any other values are kept
function writeMapViewToQueryString(queryString: string, center: GeoPoint, zoom: number) {
  const searchParams = new URLSearchParams(queryString)
  searchParams.set('lat', center.lat_decimal.toFixed(4))
  searchParams.set('lon', center.lon_decimal.toFixed(4))
  searchParams.set('zoom', String(zoom))
  return toQueryString(searchParams)
}

export type AirportSelectPayload = {
  airport: Airport | null
  selectedAt: string // ISO timestamp
}

export default function AirportsMapComponent({ 
  selectedCenter,
  onSelectedAirport 
}: { 
  selectedCenter?: GeoPoint | null
  onSelectedAirport?: (p: AirportSelectPayload) => void 
} = {}) {
  const { findContinentsIntersectingRegion } = useContinentSearch()

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [/*continentsInView*/ _1, setContinentsInView] = useState<Continent[] | null>(null)
  const [airportsInView, setAirportsInView] = useState<Airport[]>([])
  const centerRef = useRef<GeoPoint| null>(null)
  const [/*selectedCenterState*/, setSelectedCenterState] = useState<GeoPoint | null>(selectedCenter ?? null)
  const { searchAirports } = useAirportSearch()

  // Track last selection as React state — this is core behavior of the
  // MapComponent and consumers may rely on it. Using state makes the
  // selection explicit and observable.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [/* lastSelectedAirport */ _2, setLastSelectedAirport] = useState<Airport | null>(null)
  // Also track a ref mirror of the selected airport so callbacks that are
  // passed to children don't need to include `lastSelectedAirport` in their
  // dependency arrays (which would cause needless re-creation). Keep the
  // ref in sync with state when selection changes.
  const lastSelectedAirportRef = useRef<Airport | null>(null)
  // Simple in-memory cache for airport lookups by id (code). This avoids
  // repeated fetches to the accessor and keeps the selected-airport lookup
  // fast.
  const airportCacheRef = useRef<Map<string, Airport | null>>(new Map())
  const { getByCode: getAirportByCode } = useAirports()

  // Initial map view from the query string (?lat=&lon=&zoom=), read on the
  // first render only, so later url changes never override the user's panning
  // and zooming. Kept in state so the values passed to the map host stay the
  // same object on every render (the host rebuilds the map if they change).
  const [searchParams] = useSearchParams()
  const [initialView] = useState(() => readMapViewFromQueryString(searchParams))

  // Used to write the current map view back to the url. navigate keeps the same
  // identity while the path stays the same (unlike setSearchParams, which
  // changes with every url change and would make the host rebuild the map).
  const navigate = useNavigate()

  // The view the map first reported, and whether the user has since moved away
  // from it. The view is only written to the url once the user has moved the
  // map, so lat/lon in the url always mean a position somebody chose (and the
  // untouched default view never gets picked up by the From Point tab)
  const startViewRef = useRef<string | null>(null)
  const userHasMovedMapRef = useRef(false)

  useEffect(() => {
    if (selectedCenter !== null) {
      setSelectedCenterState(selectedCenter!)
      centerRef.current = selectedCenter!
    }
  }, [selectedCenter])

  const handleMapUpdated = useCallback(async (b: MapBoundsPayload) => {
    console.log('AirportsMapComponent: bounds changed', b)
    const region: GeoRegion = { southWest: b.southWest, northEast: b.northEast }
    try {
      const list = await findContinentsIntersectingRegion(region)
      setContinentsInView(list)
      // Clear selection when the map view changes — but only if the
      // previously-selected airport is no longer visible. If the user pans
      // slightly such that the airport remains in view, keep the selection.
      try {
        const prev = lastSelectedAirportRef.current
        if (prev) {
          const inBounds = isInBounds({ southWest: b.southWest, northEast: b.northEast }, prev.lat_decimal, prev.lon_decimal)
          if (!inBounds) {
            lastSelectedAirportRef.current = null
            setLastSelectedAirport(null)
          }
        }
      } catch {
        // ignore any unexpected shape errors and clear selection to be safe
        lastSelectedAirportRef.current = null
        setLastSelectedAirport(null)
      }
      console.log('AirportsMapComponent: continents in view', list)

      // Store center for caller debugging / current position usage
      centerRef.current = b.center

      // Write the current view back to the url, replacing the current history
      // entry so that panning and zooming don't fill up the back button.
      // Compared as the text written to the url, so tiny differences don't count.
      const search = writeMapViewToQueryString(window.location.search, b.center, b.zoom)
      startViewRef.current ??= search
      if (search !== startViewRef.current) {
        userHasMovedMapRef.current = true
      }
      if (userHasMovedMapRef.current) {
        navigate({ search }, { replace: true, state: currentPageVisitState() })
      }

      // Build airport search params using bounds and the continent codes to narrow the search
      const params: AirportSearchParams = {
        maxLatitude: b.northEast.lat_decimal,
        minLatitude: b.southWest.lat_decimal,
        maxLongitude: b.northEast.lon_decimal,
        minLongitude: b.southWest.lon_decimal,
      }

      if (list?.length) {
        params.continentCodes = list.map(c => c.code as ContinentCode)
      }

      // Execute airport search and store results in state so the map host can render markers
      const airportSearchResults = await searchAirports(params)
      setAirportsInView(airportSearchResults.airports)
      console.log('AirportsMapComponent: airports found for current view', airportSearchResults.airports.length)
    } catch (e) {
      console.error('AirportsMapComponent: failed to get continents for bounds', e)
    }
  }, [findContinentsIntersectingRegion, searchAirports, navigate])

  // Convert domain airports -> marker data for the Leaflet host
  const markers = useMemo(() => {
    return airportsInView.map(a => ({ id: a.code, lat: a.lat_decimal, lon: a.lon_decimal, title: a.name, popupHtml: `<strong>${a.name}</strong><br/>${a.code}` }))
  }, [airportsInView])

  // Helper to determine whether a lat/lon lies within a GeoRegion. Handles
  // the antimeridian case where southWest.lon > northEast.lon.
  const isInBounds = (region: GeoRegion, lat: number, lon: number) => {
    const sw = region.southWest
    const ne = region.northEast
    const latIn = lat >= sw.lat_decimal && lat <= ne.lat_decimal
    let lonIn = false
    if (sw.lon_decimal <= ne.lon_decimal) {
      // normal case
      lonIn = lon >= sw.lon_decimal && lon <= ne.lon_decimal
    } else {
      // bounds cross the antimeridian (e.g., sw.lon=170, ne.lon=-170)
      lonIn = lon >= sw.lon_decimal || lon <= ne.lon_decimal
    }
    return latIn && lonIn
  }

  // Prefer keeping control flow out of the state setter. Use a ref for the
  // comparison (fast, synchronous) then update state for UI. This keeps the
  // decision logic testable and separate from state application.
  const handleMarkerSelect = useCallback(async (p: MarkerSelectPayload) => {
    try {
      // Synchronous check against ref to avoid stale-closure pitfalls.
      // If the same airport is clicked again, do not ignore it — still
      // notify listeners. We keep the cache lookup to avoid extra work.
      if (lastSelectedAirportRef.current && lastSelectedAirportRef.current.code === p.id) {
        console.log('AirportsMapComponent: marker select (same as last) - will still notify listeners', p.id)
        // continue — we do not return here so onSelectedAirport is raised
      }

      // Check local cache first
      let found = airportCacheRef.current.get(p.id)
      if (found === undefined) {
        // Not cached — fetch from accessor (may hit the JSON backend once)
        try {
          found = await getAirportByCode(p.id)
        } catch (fetchErr) {
          console.warn('AirportsMapComponent: getAirportByCode failed for', p.id, fetchErr)
          found = null
        }
        airportCacheRef.current.set(p.id, found)
      }

      // Update state and ref so consumers can respond to the selection and
      // callbacks can read the latest value synchronously.
      lastSelectedAirportRef.current = found
      setLastSelectedAirport(found)
      // Notify parent via prop if provided, include timestamp
      try {
        if (typeof onSelectedAirport === 'function') {
          onSelectedAirport({ airport: found, selectedAt: new Date().toISOString() })
        }
      } catch (nerr) {
        console.error('AirportsMapComponent: onSelectedAirport handler threw', nerr)
      }
      console.log('AirportsMapComponent: marker selected', p.id, found)
      // TODO: trigger any further actions (detail panel, fetch extra data, etc.)
    } catch (e) {
      console.error('AirportsMapComponent: error handling marker select', e)
    }
  }, [getAirportByCode, onSelectedAirport])

  return (
    <div className="airports-map-component">
      <LeafletMapHostComponent centerGeoPoint={initialView.center} zoom={initialView.zoom} mapUpdatedEvent={handleMapUpdated} markers={markers} onMarkerSelect={handleMarkerSelect} />
    </div>
  )
}
