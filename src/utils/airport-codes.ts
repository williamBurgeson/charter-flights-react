import type { Airport } from '../models/airport.model'

// Whether an airport is among the codes picked. They are IATA codes (LHR), as users know
// them, but links from before we used those have ICAO codes (EGLL). They can't be mixed
// up: IATA codes have three letters and ICAO codes four
export function isAirportIn(codes: string[], airport: Airport): boolean {
  return codes.includes(airport.iata) || codes.includes(airport.code)
}
