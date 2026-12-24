import MapLibreGlobeHostComponent from '../MapLibreGlobeHostComponent'
import type { GeoPoint } from '../../models/geo-types'

// Same default as the From Point tab
const defaultCenter: GeoPoint = { lat_decimal: 50, lon_decimal: 0 }

export default function FlightRouteGlobeComponent() {
  return <MapLibreGlobeHostComponent initialCenter={defaultCenter} />
}
