import type { AirportSlot } from '../components/flight-search/AirportSlotComponent'
import type { DepartureDates } from '../components/flight-search/DepartureDatesComponent'
import { readAirportSlot, writeAirportSlot } from './airport-slot-query-string'
import { readDepartureDates, writeDepartureDates } from './departure-dates-query-string'
import { toQueryString } from './query-string-utils'

// Everything the Criteria tab searches on
export type FlightCriteria = {
  from: AirportSlot
  to: AirportSlot
  either: AirportSlot
  dates: DepartureDates
}

export function readFlightCriteria(searchParams: URLSearchParams): FlightCriteria {
  return {
    from: readAirportSlot(searchParams, 'from'),
    to: readAirportSlot(searchParams, 'to'),
    either: readAirportSlot(searchParams, 'either'),
    dates: readDepartureDates(searchParams),
  }
}

export function writeFlightCriteria(searchParams: URLSearchParams, criteria: FlightCriteria) {
  writeAirportSlot(searchParams, 'from', criteria.from)
  writeAirportSlot(searchParams, 'to', criteria.to)
  writeAirportSlot(searchParams, 'either', criteria.either)
  writeDepartureDates(searchParams, criteria.dates)
}

// The criteria in the url as one string, the same whatever else the url
// holds (page, asOf, tab), so it changes only when the criteria do
export function flightCriteriaKey(searchParams: URLSearchParams): string {
  const onlyCriteria = new URLSearchParams()
  writeFlightCriteria(onlyCriteria, readFlightCriteria(searchParams))
  return toQueryString(onlyCriteria)
}
