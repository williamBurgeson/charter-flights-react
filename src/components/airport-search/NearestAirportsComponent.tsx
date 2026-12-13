import './NearestAirportsComponent.css'
import CurrentPositionSelectorComponent from './CurrentPositionSelectorComponent'
import type { GeoPoint } from '../../models/geo-types'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import NearestAirportsTableComponent from './NearestAirportsTableComponent'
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

export default function NearestAirportsComponent() {
  const [currentPosition, setCurrentPosition] = useState<GeoPoint | null>(null)

  // Starting position from the query string, read on the first render only
  const [searchParams] = useSearchParams()
  const [initialPosition] = useState(() => readPositionFromQueryString(searchParams))

  return (
    <div className="nearest-airports">
      <div className="nearest-airports-header">Nearest airports</div>
      <CurrentPositionSelectorComponent initialPosition={initialPosition} onPositionSelected={(p) => setCurrentPosition(p)} />
      <NearestAirportsTableComponent currentPosition={currentPosition}  />
    </div>
  )
}
