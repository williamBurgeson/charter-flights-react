import { useMemo } from 'react'
import MapLibreGlobeHostComponent from '../MapLibreGlobeHostComponent'
import { flightView } from './flight-view'
import { createPlaneImage } from './plane-image'
import type { GeoPoint } from '../../models/geo-types'
import { greatCirclePath, headingAlongGreatCircle } from '../../utils/great-circle'

// Same default as the From Point tab
const defaultCenter: GeoPoint = { lat_decimal: 50, lon_decimal: 0 }

// The route's glow, like a light saber
const routeLook = { color: '#39ffd0', width: 2, glow: true }

// The route between two places on the globe, or just the globe without them
export default function FlightRouteGlobeComponent({ from, to }: { from?: GeoPoint; to?: GeoPoint }) {
  const planeImage = useMemo(() => createPlaneImage(), [])
  const route = useMemo(() => (from && to ? greatCirclePath(from, to) : undefined), [from, to])
  const lines = useMemo(() => (route ? [{ points: route, ...routeLook }] : undefined), [route])
  const view = useMemo(() => (route ? flightView(route) : undefined), [route])

  // Waiting at the departure airport, facing along the route
  const markers = useMemo(
    () => (from && to && planeImage ? [{ image: planeImage, position: from, rotation: headingAlongGreatCircle(from, to, 0) }] : undefined),
    [from, to, planeImage],
  )

  return <MapLibreGlobeHostComponent initialCenter={defaultCenter} view={view} lines={lines} markers={markers} />
}
