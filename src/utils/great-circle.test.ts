import { describe, expect, it } from 'vitest'
import { angleBetween, greatCirclePath, headingAlongGreatCircle, pointAlongGreatCircle, toGeoPoint, toSpherePoint } from './great-circle'
import type { GeoPoint } from '../models/geo-types'

const LONDON: GeoPoint = { lat_decimal: 51.471, lon_decimal: -0.46 }
const TOKYO: GeoPoint = { lat_decimal: 35.55, lon_decimal: 139.787 }
const PARIS: GeoPoint = { lat_decimal: 49.013, lon_decimal: 2.55 }
const AUCKLAND: GeoPoint = { lat_decimal: -37.008, lon_decimal: 174.792 }
const LOS_ANGELES: GeoPoint = { lat_decimal: 33.942, lon_decimal: -118.408 }
const USHUAIA: GeoPoint = { lat_decimal: -54.843, lon_decimal: -68.296 }

const EARTH_RADIUS_KM = 6371
const distanceKm = (from: GeoPoint, to: GeoPoint) => angleBetween(from, to) * EARTH_RADIUS_KM
const highestLatitude = (path: GeoPoint[]) => Math.max(...path.map(p => p.lat_decimal))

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

describe('angleBetween', () => {
  it.each([
    ['Paris', PARIS, 347],
    ['Tokyo', TOKYO, 9590],
    ['Auckland', AUCKLAND, 18360],
  ])('gives the distance from London to %s', (_name, to, expectedKm) => {
    expect(Math.abs(distanceKm(LONDON, to) - expectedKm)).toBeLessThan(10)
  })
})

describe('pointAlongGreatCircle', () => {
  it('is halfway in distance at fraction 0.5', () => {
    const middle = pointAlongGreatCircle(LONDON, TOKYO, 0.5)

    expect(distanceKm(LONDON, middle)).toBeCloseTo(distanceKm(middle, TOKYO))
  })
})

describe('greatCirclePath', () => {
  it('starts and ends at the two places', () => {
    const path = greatCirclePath(LONDON, TOKYO, 50)

    expect(path).toHaveLength(50)
    expect(distanceKm(path[0], LONDON)).toBeCloseTo(0)
    expect(distanceKm(path[49], TOKYO)).toBeCloseTo(0)
  })

  it('goes over Arctic Russia from London to Tokyo', () => {
    expect(highestLatitude(greatCirclePath(LONDON, TOKYO))).toBeCloseTo(71, 0)
  })

  it('goes within 10 degrees of the North Pole from London to Auckland', () => {
    expect(highestLatitude(greatCirclePath(LONDON, AUCKLAND))).toBeGreaterThan(80)
  })

  it('has points an equal distance apart, even most of the way round the world', () => {
    const path = greatCirclePath(LONDON, AUCKLAND)
    const steps = path.slice(1).map((point, i) => distanceKm(path[i], point))

    expect(Math.max(...steps) - Math.min(...steps)).toBeLessThan(0.001)
  })
})

describe('awkward routes', () => {
  it('stays put when both places are the same', () => {
    greatCirclePath(LONDON, LONDON, 5).forEach(point => expect(point).toEqual(LONDON))
  })

  it('goes over the North Pole between exact opposites', () => {
    const opposite: GeoPoint = { lat_decimal: -LONDON.lat_decimal, lon_decimal: LONDON.lon_decimal + 180 }
    const path = greatCirclePath(LONDON, opposite, 181)
    const steps = path.slice(1).map((point, i) => distanceKm(path[i], point))

    expect(highestLatitude(path)).toBeGreaterThan(89)
    expect(distanceKm(path[180], opposite)).toBeCloseTo(0)
    expect(Math.max(...steps) - Math.min(...steps)).toBeLessThan(0.001)
  })

  it.each([
    ['eastwards', AUCKLAND, LOS_ANGELES, LOS_ANGELES.lon_decimal + 360],
    ['westwards', LOS_ANGELES, AUCKLAND, AUCKLAND.lon_decimal - 360],
  ])('crosses the date line %s without a jump', (_name, from, to, expectedLastLon) => {
    const path = greatCirclePath(from, to)
    const jumps = path.slice(1).map((point, i) => Math.abs(point.lon_decimal - path[i].lon_decimal))

    expect(Math.max(...jumps)).toBeLessThan(5)
    expect(path[path.length - 1].lon_decimal).toBeCloseTo(expectedLastLon)
  })
})

describe('headingAlongGreatCircle', () => {
  const EQUATOR: GeoPoint = { lat_decimal: 0, lon_decimal: 0 }

  it.each([
    ['north', { lat_decimal: 10, lon_decimal: 0 }, 0],
    ['east', { lat_decimal: 0, lon_decimal: 10 }, 90],
    ['south', { lat_decimal: -10, lon_decimal: 0 }, 180],
    ['west', { lat_decimal: 0, lon_decimal: -10 }, 270],
  ])('points %s', (_name, to, expected) => {
    expect(headingAlongGreatCircle(EQUATOR, to, 0.5)).toBeCloseTo(expected)
  })

  it('leaves London for Tokyo heading north-east and arrives heading south-east', () => {
    expect(headingAlongGreatCircle(LONDON, TOKYO, 0)).toBeCloseTo(31.4, 0)
    expect(headingAlongGreatCircle(LONDON, TOKYO, 1)).toBeCloseTo(156.5, 0)
  })

  it('points the opposite way on the return flight', () => {
    const there = headingAlongGreatCircle(LONDON, AUCKLAND, 0.3)
    const back = headingAlongGreatCircle(AUCKLAND, LONDON, 0.7)

    expect(Math.abs(there - back)).toBeCloseTo(180)
  })

  it('turns from north to south at the pole between exact opposites', () => {
    const opposite: GeoPoint = { lat_decimal: -LONDON.lat_decimal, lon_decimal: LONDON.lon_decimal + 180 }

    expect(headingAlongGreatCircle(LONDON, opposite, 0)).toBe(0)
    expect(headingAlongGreatCircle(LONDON, opposite, 1)).toBe(180)
  })
})
