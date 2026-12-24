import dayjs from 'dayjs'
import './FlightSummaryComponent.css'
import type { Airport } from '../../models/airport.model'

// country: its name. timeZone: its IANA name. Either may still be loading
export type FlightEnd = { airport: Airport; country?: string; time: Date; timeZone?: string }

function FlightEndDisplay({ label, end: { airport, country, time, timeZone } }: { label: string; end: FlightEnd }) {
  const local = timeZone ? dayjs(time).tz(timeZone) : undefined
  return (
    <div>
      <div className="flight-summary-code">{airport.iata}</div>
      <div>{airport.name}</div>
      <div className="flight-summary-detail">{[airport.city, country].filter(Boolean).join(', ')}</div>
      <div className="flight-summary-time">{label} {local?.format('HH:mm, ddd D MMM')}</div>
    </div>
  )
}

// A flight's two airports with the local times there, and how long and far it is
export default function FlightSummaryComponent({ from, to, duration, distanceKm }: {
  from: FlightEnd
  to: FlightEnd
  duration: { hours: number; minutes: number }
  distanceKm: number
}) {
  return (
    <div className="flight-summary">
      <FlightEndDisplay label="Departs" end={from} />
      <div className="flight-summary-middle">
        <div className="flight-summary-arrow" aria-label="to">→</div>
        <div>{duration.hours}h {duration.minutes}m</div>
        <div className="flight-summary-detail">{Math.round(distanceKm).toLocaleString('en-GB')} km</div>
      </div>
      <FlightEndDisplay label="Arrives" end={to} />
    </div>
  )
}
