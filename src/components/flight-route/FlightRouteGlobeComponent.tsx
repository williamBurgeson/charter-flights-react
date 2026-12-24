import { useMemo } from 'react'
import MapLibreGlobeHostComponent from '../MapLibreGlobeHostComponent'
import type { GeoPoint } from '../../models/geo-types'
import { greatCirclePath } from '../../utils/great-circle'

// Same default as the From Point tab
const defaultCenter: GeoPoint = { lat_decimal: 50, lon_decimal: 0 }

// The route between two places on the globe, or just the globe without them
export default function FlightRouteGlobeComponent({ from, to }: { from?: GeoPoint; to?: GeoPoint }) {
  const route = useMemo(() => (from && to ? greatCirclePath(from, to) : undefined), [from, to])

  return <MapLibreGlobeHostComponent initialCenter={defaultCenter} route={route} />
}
