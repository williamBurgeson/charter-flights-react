import './NearestAirportsComponent.css'
import CurrentPositionSelectorComponent from './CurrentPositionSelectorComponent'
import type { GeoPoint } from '../../models/geo-types'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import NearestAirportsTableComponent from './NearestAirportsTableComponent'
import { readNumber } from '../../utils/query-string-utils'
import { copyTextToClipboard } from '../../utils/clipboard-utils'
import IconButton from '@mui/material/IconButton'
import ShareIcon from '@mui/icons-material/Share'
import type { Airport } from '../../models/airport.model'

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

export default function NearestAirportsComponent({
  onAirportClick,
  selectedAirportCodes,
}: {
  // Passed down to the results table: if given, rows can be clicked and
  // report the airport, and these codes show as selected
  onAirportClick?: (airport: Airport) => void
  selectedAirportCodes?: string[]
} = {}) {
  const [currentPosition, setCurrentPosition] = useState<GeoPoint | null>(null)

  // Starting position from the query string, read on the first render only
  const [searchParams] = useSearchParams()
  const [initialPosition] = useState(() => readPositionFromQueryString(searchParams))

  // Current results page; back to the first page whenever the position changes
  const [pageIndex, setPageIndex] = useState(0)

  // The selector can report the same position more than once, so only a
  // position that is actually different counts as a change
  const handlePositionSelected = (p: GeoPoint | null) => {
    const samePosition = p?.lat_decimal === currentPosition?.lat_decimal && p?.lon_decimal === currentPosition?.lon_decimal
    if (samePosition) {
      return
    }
    setCurrentPosition(p)
    setPageIndex(0)
  }

  // Message shown briefly after the share button is clicked
  const [shareMessage, setShareMessage] = useState<string | null>(null)

  const handleShare = async () => {
    if (currentPosition === null) {
      return
    }
    const copied = await copyTextToClipboard(getShareLink(currentPosition))
    setShareMessage(copied ? 'Link copied' : "Couldn't copy link")
    setTimeout(() => setShareMessage(null), 2000)
  }

  return (
    <div className="nearest-airports">
      <div className="nearest-airports-header">
        Nearest airports
        <IconButton size="small" className="nearest-airports-share-btn" aria-label="Copy link to this position" title="Copy link to this position"
          disabled={currentPosition === null} onClick={handleShare}>
          <ShareIcon fontSize="small" />
        </IconButton>
        {shareMessage && <span className="nearest-airports-share-message">{shareMessage}</span>}
      </div>
      <CurrentPositionSelectorComponent initialPosition={initialPosition} onPositionSelected={handlePositionSelected} />
      <NearestAirportsTableComponent currentPosition={currentPosition} pageIndex={pageIndex} onPageChange={setPageIndex}
        onAirportClick={onAirportClick} selectedAirportCodes={selectedAirportCodes} />
    </div>
  )
}
