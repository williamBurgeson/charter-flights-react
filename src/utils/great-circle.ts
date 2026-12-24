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

// Between exact opposites every direction is equally short, so we pick north
function pointOverNorthPole(from: GeoPoint, to: GeoPoint, fraction: number): GeoPoint {
  const lat = from.lat_decimal + fraction * 180
  return lat <= 90
    ? { lat_decimal: lat, lon_decimal: from.lon_decimal }
    : { lat_decimal: 180 - lat, lon_decimal: to.lon_decimal }
}

// The place part of the way along the great circle: 0 is the start, 1 the end.
// Going through the Earth in a straight line would follow the same path, but
// not at a steady speed. The sines correct that, so equal steps in fraction are
// equal distances over the ground
export function pointAlongGreatCircle(from: GeoPoint, to: GeoPoint, fraction: number): GeoPoint {
  const angle = angleBetween(from, to)
  if (Math.sin(angle) < 1e-9) {
    // The same place, or exact opposites: the sum below would divide by zero
    return angle < 1 ? from : pointOverNorthPole(from, to, fraction)
  }
  const a = toSpherePoint(from)
  const b = toSpherePoint(to)
  const fromShare = Math.sin((1 - fraction) * angle) / Math.sin(angle)
  const toShare = Math.sin(fraction * angle) / Math.sin(angle)
  return toGeoPoint({
    x: fromShare * a.x + toShare * b.x,
    y: fromShare * a.y + toShare * b.y,
    z: fromShare * a.z + toShare * b.z,
  })
}

// Evenly spaced points from start to end (both included), enough to draw as a smooth line.
// Longitudes carry on past 180 (or -180) when the path crosses the date line, e.g.
// 179, 181 rather than 179, -179, which would be drawn the long way round the world
export function greatCirclePath(from: GeoPoint, to: GeoPoint, pointCount = 200): GeoPoint[] {
  const path: GeoPoint[] = []
  for (let i = 0; i < pointCount; i++) {
    const point = pointAlongGreatCircle(from, to, i / (pointCount - 1))
    const previousLon = path.at(-1)?.lon_decimal ?? point.lon_decimal
    const turns = Math.round((previousLon - point.lon_decimal) / 360)
    path.push({ ...point, lon_decimal: point.lon_decimal + turns * 360 })
  }
  return path
}

// Which way a plane on the great circle is pointing, in degrees clockwise from
// north. It changes along the way, even though the path never turns
export function headingAlongGreatCircle(from: GeoPoint, to: GeoPoint, fraction: number): number {
  const angle = angleBetween(from, to)
  if (Math.sin(angle) < 1e-9) {
    // Nowhere to go, or over the North Pole: north until the pole, then south
    return angle < 1 || from.lat_decimal + fraction * 180 < 90 ? 0 : 180
  }
  const a = toSpherePoint(from)
  const b = toSpherePoint(to)
  // The direction of travel in 3D: how the position changes with fraction
  const fromShare = -Math.cos((1 - fraction) * angle)
  const toShare = Math.cos(fraction * angle)
  const x = fromShare * a.x + toShare * b.x
  const y = fromShare * a.y + toShare * b.y
  const z = fromShare * a.z + toShare * b.z
  // How much of that is towards the east and north, as seen from the plane
  const plane = pointAlongGreatCircle(from, to, fraction)
  const lat = toRadians(plane.lat_decimal)
  const lon = toRadians(plane.lon_decimal)
  const east = -x * Math.sin(lon) + y * Math.cos(lon)
  const north = -(x * Math.cos(lon) + y * Math.sin(lon)) * Math.sin(lat) + z * Math.cos(lat)
  return (toDegrees(Math.atan2(east, north)) + 360) % 360
}
