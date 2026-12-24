import { toSpherePoint } from './great-circle'
import type { Airport } from '../models/airport.model'
import type { GeoPoint } from '../models/geo-types'
import type { TimeZone } from '../models/timezone.model'

const earthRadiusKm = 6371
const farthestAirportKm = 500

// Out at sea, clocks go by longitude: an hour for every 15 degrees. In these
// zones' names the sign is the wrong way round, so Etc/GMT-9 is 9 hours ahead of UTC
function zoneAtSea({ lon_decimal }: GeoPoint): string {
  const hoursAhead = Math.round((lon_decimal - 360 * Math.round(lon_decimal / 360)) / 15)
  return hoursAhead === 0 ? 'Etc/GMT' : `Etc/GMT${hoursAhead > 0 ? '-' : '+'}${Math.abs(hoursAhead)}`
}

// Finds the time zone of anywhere on Earth, as its IANA name: that of the nearest
// airport, or by longitude if none is near. An estimate, as it doesn't know the
// zones' borders, so it can be out by a zone close to one
export function makeTimeZoneLookup(airports: Airport[], timeZones: TimeZone[]): (place: GeoPoint) => string {
  const ianaNames = new Map(timeZones.map(({ code, iana }) => [code, iana]))
  const known = airports.flatMap((airport) => {
    const iana = ianaNames.get(airport.timeZone)
    return iana ? [{ iana, point: toSpherePoint(airport) }] : []
  })
  const nearEnough = Math.cos(farthestAirportKm / earthRadiusKm)

  return (place) => {
    const { x, y, z } = toSpherePoint(place)
    let nearest: string | null = null
    let closeness = nearEnough // the cosine of the angle between them: 1 is the same place
    known.forEach(({ iana, point }) => {
      const cosine = x * point.x + y * point.y + z * point.z
      if (cosine > closeness) {
        closeness = cosine
        nearest = iana
      }
    })
    return nearest ?? zoneAtSea(place)
  }
}
