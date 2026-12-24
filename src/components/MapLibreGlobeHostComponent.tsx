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

// name: markers with the same image share it by name
// pixelRatio: 2 if data is twice the size it should be on screen, to stay sharp
export type MarkerImage = { name: string; data: ImageData; pixelRatio: number }

// An image lying flat on the globe. rotation: degrees clockwise from north
export type GlobeMarker = { image: MarkerImage; position: GeoPoint; rotation?: number }

function drawMarkers(map: Map, markers: GlobeMarker[]) {
  const source = map.getSource<GeoJSONSource>('markers')
  if (source === undefined) {
    return // the style is still loading: see style.load below
  }
  markers.forEach(({ image }) => {
    if (!map.hasImage(image.name)) {
      map.addImage(image.name, image.data, { pixelRatio: image.pixelRatio })
    }
  })
  source.setData({
    type: 'FeatureCollection',
    features: markers.map(({ image, position, rotation = 0 }) => ({
      type: 'Feature',
      properties: { image: image.name, rotation },
      geometry: { type: 'Point', coordinates: [position.lon_decimal, position.lat_decimal] },
    })),
  })
}

const noRoute: GeoPoint[] = []
const noMarkers: GlobeMarker[] = []

// The only component that uses MapLibre, to keep it out of the rest of the app
export default function MapLibreGlobeHostComponent({
  initialCenter,
  route = noRoute,
  markers = noMarkers,
}: {
  // Where the globe opens. Later changes are ignored, so the map is only created once
  initialCenter: GeoPoint
  // The line to draw, as points close enough together to look smooth. Any list
  // of points will do: it doesn't have to be a great circle
  route?: GeoPoint[]
  // Keep the array stable (state or memo), as a new one is drawn again
  markers?: GlobeMarker[]
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Map | null>(null)
  const initialCenterRef = useRef(initialCenter)
  const routeRef = useRef(route)
  const markersRef = useRef(markers)
  const [isUnsupported, setIsUnsupported] = useState(false)

  useEffect(() => {
    routeRef.current = route
    if (mapRef.current !== null) {
      drawRoute(mapRef.current, route)
    }
  }, [route])

  useEffect(() => {
    markersRef.current = markers
    if (mapRef.current !== null) {
      drawMarkers(mapRef.current, markers)
    }
  }, [markers])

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
    map.on('style.load', () => {
      drawRoute(map, routeRef.current)
      drawMarkers(map, markersRef.current)
    })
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
