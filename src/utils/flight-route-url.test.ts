import { expect, it } from 'vitest'
import { flightRouteUrl } from './flight-route-url'

it('gives the airports, and the departure time in UTC', () => {
  expect(flightRouteUrl({
    originAirportIata: 'LHR',
    destinationAirportIata: 'HND',
    departureTime: new Date('2026-12-25T03:05:59.123+09:00'),
  })).toBe('/flight-route?from=LHR&to=HND&depart=2026-12-24T18:05Z')
})
