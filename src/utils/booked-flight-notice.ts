import type { RoutedFlight } from './flight-route-url'
import type { PageVisitState } from './page-visit'

// What the booking page passes to the flight search, in the navigation state,
// so the flight search can say what was booked. The toast can't be shown on
// the booking page itself: it would disappear as the page is left.
export type BookedFlightNotice = {
  flight: RoutedFlight
  // As the clock reads at the departure airport, e.g. '09:30 on Mon 28 Dec'
  departsLocal: string
  // Where that clock is, e.g. 'Le Havre'
  departurePlace: string
}

export type BookedFlightState = PageVisitState & { bookedFlight?: BookedFlightNotice }

// The notice in a location's state, if there is one
export function readBookedFlightNotice(state: unknown): BookedFlightNotice | null {
  return (state as BookedFlightState | null)?.bookedFlight ?? null
}
