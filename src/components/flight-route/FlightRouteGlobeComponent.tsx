import { useEffect, useMemo, useRef } from 'react'
import MapLibreGlobeHostComponent, { type GlobeHandle } from '../MapLibreGlobeHostComponent'
import type { GeoPoint } from '../../models/geo-types'
import { greatCirclePath, headingAlongGreatCircle } from '../../utils/great-circle'

// Same default as the From Point tab
const defaultCenter: GeoPoint = { lat_decimal: 50, lon_decimal: 0 }

// The route between two places on the globe, or just the globe without them
export default function FlightRouteGlobeComponent({ from, to }: { from?: GeoPoint; to?: GeoPoint }) {
  const globeRef = useRef<GlobeHandle>(null)
  const route = useMemo(() => (from && to ? greatCirclePath(from, to) : undefined), [from, to])

  // Waiting at the departure airport, facing along the route
  useEffect(() => {
    globeRef.current?.setPlane(from && to ? { position: from, heading: headingAlongGreatCircle(from, to, 0) } : null)
  }, [from, to])

  return <MapLibreGlobeHostComponent ref={globeRef} initialCenter={defaultCenter} route={route} />
}
