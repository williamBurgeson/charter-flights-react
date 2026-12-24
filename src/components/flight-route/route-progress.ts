import type { GeoPoint } from '../../models/geo-types'
import { angleBetween, headingAlongGreatCircle, pointAlongGreatCircle } from '../../utils/great-circle'

// A route is a list of points, with a great circle between each and the next.
// How far along it each point is, starting with 0, in degrees around the globe
export function distancesAlong(route: GeoPoint[]): number[] {
  const distances = [0]
  for (let i = 1; i < route.length; i++) {
    distances.push(distances[i - 1] + angleBetween(route[i - 1], route[i]) * (180 / Math.PI))
  }
  return distances
}

// The place part of the way along the route (0 is the start, 1 the end), and
// which way the plane is pointing there, in degrees clockwise from north
export function placeAlong(route: GeoPoint[], fraction: number): { position: GeoPoint; heading: number } {
  const distances = distancesAlong(route)
  const distance = distances[distances.length - 1] * fraction
  // The section it is in: from this point to the next
  const next = Math.max(1, distances.findIndex((d) => d >= distance))
  const from = route[next - 1]
  const to = route[next]
  const sectionLength = distances[next] - distances[next - 1]
  const sectionFraction = sectionLength === 0 ? 0 : (distance - distances[next - 1]) / sectionLength
  return {
    position: pointAlongGreatCircle(from, to, sectionFraction),
    heading: headingAlongGreatCircle(from, to, sectionFraction),
  }
}

const halfwayRoundTheWorld = 180
const shortestSeconds = 12
const longestSeconds = 40

// How long the animation takes: longer flights take longer, but nowhere near in
// proportion, or short ones would be over in a blink
export function animationSeconds(route: GeoPoint[]): number {
  const distances = distancesAlong(route)
  const share = Math.min(1, distances[distances.length - 1] / halfwayRoundTheWorld)
  return shortestSeconds + (longestSeconds - shortestSeconds) * Math.sqrt(share)
}

const speedingUp = 0.2 // the share of the time spent speeding up, and again slowing down

// How far the plane has got after a share of the time (both 0 to 1): speeding up
// gently at first, then steady, then slowing down gently
export function distanceFlown(time: number): number {
  const topSpeed = 1 / (1 - speedingUp)
  if (time < speedingUp) return (topSpeed * time * time) / (2 * speedingUp)
  if (time > 1 - speedingUp) return 1 - distanceFlown(1 - time)
  return topSpeed * (time - speedingUp / 2)
}
