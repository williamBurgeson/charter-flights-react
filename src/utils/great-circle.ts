import type { GeoPoint } from '../models/geo-types'

// A great circle is the shortest path between two places on a sphere.
// It is easier to work out with 3D positions than with latitude and longitude

// A position on a sphere of radius 1, from its centre: x points to 0°N 0°E,
// y to 0°N 90°E, and z to the North Pole
export type SpherePoint = { x: number; y: number; z: number }

const toRadians = (degrees: number) => degrees * (Math.PI / 180)
const toDegrees = (radians: number) => radians * (180 / Math.PI)

export function toSpherePoint({ lat_decimal, lon_decimal }: GeoPoint): SpherePoint {
  const lat = toRadians(lat_decimal)
  const lon = toRadians(lon_decimal)
  return {
    x: Math.cos(lat) * Math.cos(lon),
    y: Math.cos(lat) * Math.sin(lon),
    z: Math.sin(lat),
  }
}

export function toGeoPoint({ x, y, z }: SpherePoint): GeoPoint {
  return {
    lat_decimal: toDegrees(Math.atan2(z, Math.hypot(x, y))),
    lon_decimal: toDegrees(Math.atan2(y, x)),
  }
}

// The angle between two places, seen from the centre of the Earth, in radians
export function angleBetween(from: GeoPoint, to: GeoPoint): number {
  const a = toSpherePoint(from)
  const b = toSpherePoint(to)
  const dot = a.x * b.x + a.y * b.y + a.z * b.z
  const cross = Math.hypot(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
  return Math.atan2(cross, dot)
}

// The place part of the way along the great circle: 0 is the start, 1 the end.
// Going through the Earth in a straight line would follow the same path, but
// not at a steady speed. The sines correct that, so equal steps in fraction are
// equal distances over the ground
export function pointAlongGreatCircle(from: GeoPoint, to: GeoPoint, fraction: number): GeoPoint {
  const a = toSpherePoint(from)
  const b = toSpherePoint(to)
  const angle = angleBetween(from, to)
  const fromShare = Math.sin((1 - fraction) * angle) / Math.sin(angle)
  const toShare = Math.sin(fraction * angle) / Math.sin(angle)
  return toGeoPoint({
    x: fromShare * a.x + toShare * b.x,
    y: fromShare * a.y + toShare * b.y,
    z: fromShare * a.z + toShare * b.z,
  })
}

// Evenly spaced points from start to end (both included), enough to draw as a smooth line
export function greatCirclePath(from: GeoPoint, to: GeoPoint, pointCount = 200): GeoPoint[] {
  return Array.from({ length: pointCount }, (_, i) => pointAlongGreatCircle(from, to, i / (pointCount - 1)))
}
