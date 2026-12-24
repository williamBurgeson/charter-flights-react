import type { GlobeView } from '../MapLibreGlobeHostComponent'
import type { GeoPoint } from '../../models/geo-types'
import { angleBetween } from '../../utils/great-circle'

// All in degrees around the globe (1 degree is about 111 km)
const longestWholeRoute = 60 // longer routes don't fit in view at once
const startOffCentre = 30 // how far from the centre a long route's start is
const usualHighestLatitude = 35 // of the centre, so the globe looks the usual way up
const furthestFromCentre = 55 // beyond this, places are too near the globe's edge
const wholeGlobe = 90

const degreesBetween = (a: GeoPoint, b: GeoPoint) => angleBetween(a, b) * (180 / Math.PI)

// How far along the route each point is, starting with 0
function distancesAlong(route: GeoPoint[]): number[] {
  const distances = [0]
  for (let i = 1; i < route.length; i++) {
    distances.push(distances[i - 1] + degreesBetween(route[i - 1], route[i]))
  }
  return distances
}

// The best view of a route before the flight starts. Any list of points will do,
// as long as they are close together: it doesn't have to be a great circle
export function flightView(route: GeoPoint[]): GlobeView {
  const distances = distancesAlong(route)
  const length = distances[distances.length - 1]
  const pointAt = (distance: number) => route[distances.findIndex((d) => d >= distance)]

  // Short: all of it, as large as it will go
  if (length <= longestWholeRoute) {
    const center = pointAt(length / 2)
    const furthest = Math.max(...route.map((point) => degreesBetween(center, point)))
    return { center, radius: furthest * 1.25 }
  }

  // Long: the start of it, off to one side, with the way ahead in view
  const start = route.filter((_, i) => distances[i] <= startOffCentre * 2)
  const ahead = pointAt(startOffCentre)
  const centreWithin = (highestLatitude: number): GeoPoint => ({
    lat_decimal: Math.max(-highestLatitude, Math.min(highestLatitude, ahead.lat_decimal)),
    lon_decimal: ahead.lon_decimal,
  })
  // Go nearer a pole than usual only as far as the route needs
  let highestLatitude = usualHighestLatitude
  while (
    highestLatitude < 90 &&
    start.some((point) => degreesBetween(centreWithin(highestLatitude), point) > furthestFromCentre)
  ) {
    highestLatitude += 5
  }
  return { center: centreWithin(highestLatitude), radius: wholeGlobe }
}
