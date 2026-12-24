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
