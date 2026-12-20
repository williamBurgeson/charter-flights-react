import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import NearestAirportsComponent from './NearestAirportsComponent'
import type { GeoPoint } from '../../models/geo-types'
import { readNumber } from '../../utils/query-string-utils'

// The position requested in the query string (?lat=&lon=); null unless both
// are present and valid
function readPositionFromQueryString(searchParams: URLSearchParams): GeoPoint | null {
  const lat = readNumber(searchParams, 'lat')
  const lon = readNumber(searchParams, 'lon')

  if (lat === null || lon === null) {
    return null
  }

  return { lat_decimal: lat, lon_decimal: lon }
}

// A link to this tab at the given position. Rounded to 2 decimal places (about
// 1km), as shown on screen, so a shared link never gives an exact location.
// Uses the current page address, so the site prefix on the live site is kept.
function getShareLink(position: GeoPoint): string {
  const searchParams = new URLSearchParams()
  searchParams.set('tab', 'point')
  searchParams.set('lat', position.lat_decimal.toFixed(2))
  searchParams.set('lon', position.lon_decimal.toFixed(2))
  return `${window.location.origin}${window.location.pathname}?${searchParams.toString()}`
}

// The From Point tab: the nearest airports, started from the url. The
// component itself knows nothing about the url; this one reads the starting
// position from it and supplies the share link back to this tab.
export default function NearestAirportsTabComponent() {
  // Starting position from the query string, read on the first render only
  const [searchParams] = useSearchParams()
  const [initialPosition] = useState(() => readPositionFromQueryString(searchParams))

  return <NearestAirportsComponent initialPosition={initialPosition} getShareLink={getShareLink} />
}
