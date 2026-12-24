import type { GeoPoint } from '../models/geo-types'

const toRadians = (degrees: number) => degrees * (Math.PI / 180)
const toDegrees = (radians: number) => radians * (180 / Math.PI)

const noonAtStartOf2000 = Date.UTC(2000, 0, 1, 12)
const millisecondsPerDay = 24 * 60 * 60 * 1000

// Where on Earth the sun is directly overhead. From the Astronomical Almanac's short
// formula, good to about 0.01° for years around now
export function placeUnderSun(time: Date): GeoPoint {
  const days = (time.getTime() - noonAtStartOf2000) / millisecondsPerDay

  // How far round its yearly path the sun is: the average, then corrected for the Earth
  // going faster when it is nearer the sun
  const average = 280.46 + 0.9856474 * days
  const sinceNearest = toRadians(357.528 + 0.9856003 * days)
  const alongPath = toRadians(average + 1.915 * Math.sin(sinceNearest) + 0.02 * Math.sin(2 * sinceNearest))

  // That path is tilted from the equator, which gives us the seasons
  const tilt = toRadians(23.439 - 0.0000004 * days)
  const lat = Math.asin(Math.sin(tilt) * Math.sin(alongPath))
  const eastOnSky = toDegrees(Math.atan2(Math.cos(tilt) * Math.sin(alongPath), Math.cos(alongPath)))

  // How far the Earth itself has turned: slightly more than once a day, against the stars
  const earthTurned = 280.46062 + 360.98564737 * days
  const lon = eastOnSky - earthTurned
  return {
    lat_decimal: toDegrees(lat),
    lon_decimal: lon - 360 * Math.round(lon / 360),
  }
}
