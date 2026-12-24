import { useCallback, useState } from "react"
import { Link as RouterLink } from "react-router-dom"
import Button from "@mui/material/Button"
import PublicIcon from "@mui/icons-material/Public"
import type { Flight } from "../../models/flight.model"
import { flightRouteUrl } from "../../utils/flight-route-url"
import { newPageVisitState } from "../../utils/page-visit"

// No key prop here: React reserves key for itself and never passes it to the
// component. Lists of these set key on <FlightItemDisplayComponent key=...>.
type Props = {
  flight: Flight
}

export default function FlightItemDisplayComponent({ flight }: Props) {
  const [routeVisit] = useState(newPageVisitState)

  // Quick helper to shorten verbose airport names in the UI.
  // Rules applied:
  // - Replace the whole-word "International" anywhere (case-insensitive) with "Intl."
  // - Truncate any single word longer than 15 characters to first 15 chars + '.'
  const shortenAirportName = useCallback((name: string) => {
    if (!name) return name
    // Replace International anywhere
    const replaced = name.replace(/\bInternational\b/gi, 'Intl.')
    // Truncate overly long words
    const words = replaced.split(/(\s+)/) // keep whitespace tokens so we preserve original spacing
    return words
      .map((w) => {
        // leave whitespace unchanged
        if (/^\s+$/.test(w)) return w
        // if word length > 15, truncate
        if (w.length > 15) return w.slice(0, 15) + '.'
        return w
      })
      .join('')
  }, [])

  // Simple date formatter: DD/MM/YYYY HH:mm (24-hour)
  const formatDateShort = useCallback((d: Date) => {
    if (!d) return ''
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = String(d.getFullYear())
    const hours = String(d.getHours()).padStart(2, '0')
    const minutes = String(d.getMinutes()).padStart(2, '0')
    return `${day}/${month}/${year} ${hours}:${minutes}`
  }, [])

  // As above without the year, DD/MM HH:mm, for the arrival under the departure
  const formatDateNoYear = useCallback((d: Date) => {
    if (!d) return ''
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const hours = String(d.getHours()).padStart(2, '0')
    const minutes = String(d.getMinutes()).padStart(2, '0')
    return `${day}/${month} ${hours}:${minutes}`
  }, [])

  return (
    <div className="table-row">
      <div className="airport">
        <div className="airport-code">{flight.originAirportIata}</div>
        <div className="airport-name">{shortenAirportName(flight.originAirportName)}</div>
      </div>
      <div className="date">
        <div className="date-departure">{formatDateShort(flight.departureTime)}</div>
        <div className="date-arrival">ETA {formatDateNoYear(flight.arrivalTime)}</div>
        <Button className="flight-animation-link" size="small" startIcon={<PublicIcon />}
          component={RouterLink} to={flightRouteUrl(flight)} state={routeVisit}
          aria-label={`Flight animation from ${flight.originAirportIata} to ${flight.destinationAirportIata}`}>
          Flight animation
        </Button>
      </div>
      <div className="airport dest">
        <div className="airport-code">{flight.destinationAirportIata}</div>
        <div className="airport-name">{shortenAirportName(flight.destinationAirportName)}</div>
      </div>
    </div>
  )
}
