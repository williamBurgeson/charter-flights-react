import { useState, useRef, useCallback, useMemo, useEffect } from 'react'
import LeafletMapHostComponent, { type MapBoundsPayload, type MarkerSelectPayload } from '../LeafletMapHostComponent'
import { useContinentSearch } from '../../hooks/useContinentSearch'
import type { Continent } from '../../models/continent.model'
import type { GeoPoint, GeoRegion } from '../../models/geo-types'
import { useAirportSearch } from '../../hooks/useAirportSearch'
import { useAirports } from '../../hooks/data/useAirports'
import type { Airport } from '../../models/airport.model'
import type { AirportSearchParams } from '../../hooks/useAirportSearch'
import type { ContinentCode } from '../../models/continent.model'

// The map view as the user leaves it after panning or zooming
export type MapViewPayload = {
  center: GeoPoint
  zoom: number
}

export type AirportSelectPayload = {
  airport: Airport | null
  selectedAt: string // ISO timestamp
}

export default function AirportsMapComponent({ 
  initialCenter = null,
  initialZoom = null,
  onViewChanged,
  selectedAirportCodes,
  showAirportPopups = true,
  selectedCenter,
  onSelectedAirport 
}: { 
  // Where the map starts; null for the map host's defaults. Only the first
  // values are used, so later changes never override the user's panning
  initialCenter?: GeoPoint | null
  initialZoom?: number | null
  // Raised each time the user finishes panning or zooming
  onViewChanged?: (view: MapViewPayload) => void
  // IATA codes of the airports to show as selected; leave out for none. Keep the
  // array stable (state or memo): a new array each render redraws the markers
  selectedAirportCodes?: string[]
  // Whether clicking an airport opens a bubble with its name and code. Turn
  // off where a click means something else (such as selecting it); the name
  // still shows on hover
  showAirportPopups?: boolean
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
  const { getByIata: getAirportByIata } = useAirports()

  // The starting view, captured on the first render only. Kept in state so the
  // values passed to the map host stay the same object on every render (the
  // host rebuilds the map if they change).
  const [initialView] = useState(() => ({ center: initialCenter, zoom: initialZoom }))

  // The latest onViewChanged, held in a ref so handleMapUpdated keeps the same
  // identity even if the parent passes a new function (handleMapUpdated going
  // to the host as a new function would also make it rebuild the map)
  const onViewChangedRef = useRef(onViewChanged)
  useEffect(() => {
    onViewChangedRef.current = onViewChanged
  }, [onViewChanged])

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

      // Let the parent know where the map is now (for example to put it in the url)
      onViewChangedRef.current?.({ center: b.center, zoom: b.zoom })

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
  }, [findContinentsIntersectingRegion, searchAirports])

  // Convert domain airports -> marker data for the Leaflet host
  const markers = useMemo(() => {
    return airportsInView.map(a => ({
      id: a.iata,
      lat: a.lat_decimal,
      lon: a.lon_decimal,
      title: a.name,
      popupHtml: showAirportPopups ? `<strong>${a.name}</strong><br/>${a.iata}` : undefined,
    }))
  }, [airportsInView, showAirportPopups])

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
      if (lastSelectedAirportRef.current && lastSelectedAirportRef.current.iata === p.id) {
        console.log('AirportsMapComponent: marker select (same as last) - will still notify listeners', p.id)
        // continue — we do not return here so onSelectedAirport is raised
      }

      // Check local cache first
      let found = airportCacheRef.current.get(p.id)
      if (found === undefined) {
        // Not cached — fetch from accessor (may hit the JSON backend once)
        try {
          found = await getAirportByIata(p.id)
        } catch (fetchErr) {
          console.warn('AirportsMapComponent: getAirportByIata failed for', p.id, fetchErr)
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
  }, [getAirportByIata, onSelectedAirport])

  return (
    <div className="airports-map-component">
      <LeafletMapHostComponent centerGeoPoint={initialView.center} zoom={initialView.zoom} mapUpdatedEvent={handleMapUpdated} markers={markers} selectedMarkerIds={selectedAirportCodes} onMarkerSelect={handleMarkerSelect} />
    </div>
  )
}
