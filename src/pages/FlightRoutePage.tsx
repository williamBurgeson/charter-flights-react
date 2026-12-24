import { lazy, Suspense } from 'react'

// Loaded only when this page is opened: MapLibre is large
const FlightRouteGlobeComponent = lazy(() => import('../components/flight-route/FlightRouteGlobeComponent'))

export default function FlightRoutePage() {
  return (
    <div className="table-box">
      <h2>Flight Route</h2>
      <Suspense fallback={<p>Loading globe...</p>}>
        <FlightRouteGlobeComponent />
      </Suspense>
    </div>
  )
}
