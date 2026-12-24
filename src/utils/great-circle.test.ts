import { describe, expect, it } from 'vitest'
import { toGeoPoint, toSpherePoint } from './great-circle'
import type { GeoPoint } from '../models/geo-types'

const LONDON: GeoPoint = { lat_decimal: 51.471, lon_decimal: -0.46 }
const TOKYO: GeoPoint = { lat_decimal: 35.55, lon_decimal: 139.787 }
const USHUAIA: GeoPoint = { lat_decimal: -54.843, lon_decimal: -68.296 }

describe('toSpherePoint', () => {
  it.each([
    ['0°N 0°E', { lat_decimal: 0, lon_decimal: 0 }, { x: 1, y: 0, z: 0 }],
    ['0°N 90°E', { lat_decimal: 0, lon_decimal: 90 }, { x: 0, y: 1, z: 0 }],
    ['the North Pole', { lat_decimal: 90, lon_decimal: 0 }, { x: 0, y: 0, z: 1 }],
    ['the South Pole', { lat_decimal: -90, lon_decimal: 0 }, { x: 0, y: 0, z: -1 }],
  ])('places %s', (_name, geoPoint, expected) => {
    const point = toSpherePoint(geoPoint)

    expect(point.x).toBeCloseTo(expected.x)
    expect(point.y).toBeCloseTo(expected.y)
    expect(point.z).toBeCloseTo(expected.z)
  })
})

describe('toGeoPoint', () => {
  it.each([
    ['London', LONDON],
    ['Tokyo', TOKYO],
    ['Ushuaia', USHUAIA],
  ])('turns the position of %s back into its coordinates', (_name, geoPoint) => {
    const result = toGeoPoint(toSpherePoint(geoPoint))

    expect(result.lat_decimal).toBeCloseTo(geoPoint.lat_decimal)
    expect(result.lon_decimal).toBeCloseTo(geoPoint.lon_decimal)
  })
})
