import './NearestAirportsComponent.css'
import CurrentPositionSelectorComponent from './CurrentPositionSelectorComponent'
import type { GeoPoint } from '../../models/geo-types'
import { useState } from 'react'
import NearestAirportsTableComponent from './NearestAirportsTableComponent'
import { copyTextToClipboard } from '../../utils/clipboard-utils'
import IconButton from '@mui/material/IconButton'
import ShareIcon from '@mui/icons-material/Share'
import type { Airport } from '../../models/airport.model'

// The airports nearest a position chosen by the user. Knows nothing about the
// url: the host gives the starting position and, if it can, a share link.
export default function NearestAirportsComponent({
  initialPosition = null,
  getShareLink,
  onAirportClick,
  selectedAirportCodes,
}: {
  // Where to start, if anywhere; read on the first render only
  initialPosition?: GeoPoint | null
  // A link to show these results again at a position. The share button only
  // shows if this is given: in a popup there is no page to link to
  getShareLink?: (position: GeoPoint) => string
  // Passed down to the results table: if given, rows can be clicked and
  // report the airport, and these codes show as selected
  onAirportClick?: (airport: Airport) => void
  selectedAirportCodes?: string[]
} = {}) {
  const [currentPosition, setCurrentPosition] = useState<GeoPoint | null>(null)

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
    if (currentPosition === null || !getShareLink) {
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
        {getShareLink &&
          <IconButton size="small" className="nearest-airports-share-btn" aria-label="Copy link to this position" title="Copy link to this position"
            disabled={currentPosition === null} onClick={handleShare}>
            <ShareIcon fontSize="small" />
          </IconButton>
        }
        {shareMessage && <span className="nearest-airports-share-message">{shareMessage}</span>}
      </div>
      <CurrentPositionSelectorComponent initialPosition={initialPosition} onPositionSelected={handlePositionSelected} />
      <NearestAirportsTableComponent currentPosition={currentPosition} pageIndex={pageIndex} onPageChange={setPageIndex}
        onAirportClick={onAirportClick} selectedAirportCodes={selectedAirportCodes} />
    </div>
  )
}
