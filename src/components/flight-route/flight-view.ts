import type { GlobeView } from '../MapLibreGlobeHostComponent'
import type { GeoPoint } from '../../models/geo-types'
import { angleBetween } from '../../utils/great-circle'
import { distancesAlong } from './route-progress'

// All in degrees around the globe (1 degree is about 111 km)
const longestWholeRoute = 60 // longer routes don't fit in view at once
const offCentre = 30 // how far from the centre a long route's start and end are
const usualHighestLatitude = 35 // of the centre, so the globe looks the usual way up
const furthestFromCentre = 55 // beyond this, places are too near the globe's edge
const wholeGlobe = 90

// The views at the start and end of a flight. In between, the globe turns steadily
// from one to the other (see viewDuring)
export type FlightViews = { start: GlobeView; end: GlobeView }

const degreesBetween = (a: GeoPoint, b: GeoPoint) => angleBetween(a, b) * (180 / Math.PI)

const between = (start: number, end: number, fraction: number) => start + (end - start) * fraction

// The view part of the way through the flight: 0 is the start, 1 the end. By latitude
// and longitude, so north stays up and the globe never spins, even over a pole
export function viewDuring({ start, end }: FlightViews, fraction: number): GlobeView {
  return {
    center: {
      lat_decimal: between(start.center.lat_decimal, end.center.lat_decimal, fraction),
      lon_decimal: between(start.center.lon_decimal, end.center.lon_decimal, fraction),
    },
    radius: between(start.radius, end.radius, fraction),
  }
}

// The best views of a route. Any list of points will do, as long as they are close
// together: it doesn't have to be a great circle
export function flightViews(route: GeoPoint[]): FlightViews {
  const distances = distancesAlong(route)
  const length = distances[distances.length - 1]
  const pointAt = (distance: number) => route[distances.findIndex((d) => d >= distance)]

  // Short: all of it, as large as it will go, so the globe needn't turn
  if (length <= longestWholeRoute) {
    const center = pointAt(length / 2)
    const furthest = Math.max(...route.map((point) => degreesBetween(center, point)))
    const view = { center, radius: furthest * 1.25 }
    return { start: view, end: view }
  }

  // Long: the plane starts off to one side with the way ahead in view, crosses the
  // globe, and ends as far to the other side. The globe turns by the rest
  const viewNear = (point: GeoPoint, highestLatitude: number): GlobeView => ({
    center: {
      lat_decimal: Math.max(-highestLatitude, Math.min(highestLatitude, point.lat_decimal)),
      lon_decimal: point.lon_decimal,
    },
    radius: wholeGlobe,
  })
  const viewsWithin = (highestLatitude: number): FlightViews => ({
    start: viewNear(pointAt(offCentre), highestLatitude),
    end: viewNear(pointAt(length - offCentre), highestLatitude),
  })
  const losesPlane = (views: FlightViews) => route.some((point, i) =>
    degreesBetween(viewDuring(views, distances[i] / length).center, point) > furthestFromCentre)

  // Go nearer a pole than usual only as far as the route needs
  let highestLatitude = usualHighestLatitude
  while (highestLatitude < 80 && losesPlane(viewsWithin(highestLatitude))) {
    highestLatitude += 5
  }
  return viewsWithin(highestLatitude)
}
