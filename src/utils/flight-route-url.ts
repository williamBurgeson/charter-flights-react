import type { Flight } from '../models/flight.model'

export type RoutedFlight = Pick<Flight, 'originAirportIata' | 'destinationAirportIata' | 'departureTime'>

// The address of a flight on the Flight Animation page, as FlightRouteComponent reads it:
// /flight-route?from=LHR&to=HND&depart=2026-12-24T18:00Z. By hand, as URLSearchParams
// would turn the time's colon into %3A
export function flightRouteUrl({ originAirportIata, destinationAirportIata, departureTime }: RoutedFlight): string {
  const toTheMinute = `${departureTime.toISOString().slice(0, 16)}Z`
  return `/flight-route?from=${originAirportIata}&to=${destinationAirportIata}&depart=${toTheMinute}`
}
