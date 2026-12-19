import { useState, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AirportsMapComponent, { type MapViewPayload } from './AirportsMapComponent'
import type { GeoPoint } from '../../models/geo-types'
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

// The By Map tab: the airports map, kept in step with the url. The map itself
// knows nothing about the url; this component reads the starting view from it
// and writes the view back as the user pans and zooms.
export default function AirportsMapTabComponent() {
  // Starting view from the query string, read on the first render only, so
  // later url changes never override the user's panning and zooming
  const [searchParams] = useSearchParams()
  const [initialView] = useState(() => readMapViewFromQueryString(searchParams))

  // Used to write the current map view back to the url. navigate keeps the same
  // identity while the path stays the same (unlike setSearchParams, which
  // changes with every url change)
  const navigate = useNavigate()

  // The view the map first reported, and whether the user has since moved away
  // from it. The view is only written to the url once the user has moved the
  // map, so lat/lon in the url always mean a position somebody chose (and the
  // untouched default view never gets picked up by the From Point tab)
  const startViewRef = useRef<string | null>(null)
  const userHasMovedMapRef = useRef(false)

  // Write the current view back to the url, replacing the current history
  // entry so that panning and zooming don't fill up the back button.
  // Compared as the text written to the url, so tiny differences don't count.
  const handleViewChanged = useCallback((view: MapViewPayload) => {
    const search = writeMapViewToQueryString(window.location.search, view.center, view.zoom)
    startViewRef.current ??= search
    if (search !== startViewRef.current) {
      userHasMovedMapRef.current = true
    }
    if (!userHasMovedMapRef.current) {
      return
    }
    navigate({ search }, { replace: true, state: currentPageVisitState() })
  }, [navigate])

  return (
    <AirportsMapComponent
      initialCenter={initialView.center}
      initialZoom={initialView.zoom}
      onViewChanged={handleViewChanged}
    />
  )
}
