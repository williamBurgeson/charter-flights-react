import { useEffect, useRef, useState } from 'react'
import { Map, NavigationControl, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import './MapLibreGlobeHostComponent.css'
import { globeStyle } from './globe-style'
import type { GeoPoint } from '../models/geo-types'

setWorkerUrl(workerUrl)

// Zoom 1 fits the whole globe in the container's height. A narrower container
// (phones) needs less: each zoom level doubles the size
const wholeGlobeZoom = 1
const wholeGlobeWidth = 420
function fitWholeGlobe(containerWidth: number): number {
  return wholeGlobeZoom + Math.min(0, Math.log2(containerWidth / wholeGlobeWidth))
}

function drawRoute(map: Map, route: GeoPoint[]) {
  // No source yet if the style is still loading: see style.load below
  map.getSource<GeoJSONSource>('route')?.setData({
    type: 'Feature',
    properties: {},
    geometry: { type: 'LineString', coordinates: route.map((p) => [p.lon_decimal, p.lat_decimal]) },
  })
}

const noRoute: GeoPoint[] = []

// The only component that uses MapLibre, to keep it out of the rest of the app
export default function MapLibreGlobeHostComponent({
  initialCenter,
  route = noRoute,
}: {
  // Where the globe opens. Later changes are ignored, so the map is only created once
  initialCenter: GeoPoint
  // The line to draw, as points close enough together to look smooth. Any list
  // of points will do: it doesn't have to be a great circle
  route?: GeoPoint[]
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Map | null>(null)
  const initialCenterRef = useRef(initialCenter)
  const routeRef = useRef(route)
  const [isUnsupported, setIsUnsupported] = useState(false)

  useEffect(() => {
    routeRef.current = route
    if (mapRef.current !== null) {
      drawRoute(mapRef.current, route)
    }
  }, [route])

  useEffect(() => {
    if (containerRef.current === null) {
      return
    }
    const { lat_decimal, lon_decimal } = initialCenterRef.current
    let map: Map
    try {
      map = new Map({
        container: containerRef.current,
        style: globeStyle,
        center: [lon_decimal, lat_decimal],
        zoom: fitWholeGlobe(containerRef.current.clientWidth),
      })
    } catch (e) {
      // MapLibre throws if the browser has no WebGL
      console.error('Could not create the globe', e)
      setIsUnsupported(true)
      return
    }
    map.addControl(new NavigationControl())
    map.on('style.load', () => drawRoute(map, routeRef.current))
    mapRef.current = map
    return () => {
      mapRef.current = null
      map.remove()
    }
  }, [])

  if (isUnsupported) {
    return <p>Sorry, this browser can't show the globe.</p>
  }

  return <div ref={containerRef} className="maplibre-globe-container" />
}
