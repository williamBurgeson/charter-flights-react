import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { Map, NavigationControl, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import './MapLibreGlobeHostComponent.css'
import { globeStyle } from './globe-style'
import { createPlaneImage, planePixelRatio } from './plane-image'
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

// heading: degrees clockwise from north
export type Plane = { position: GeoPoint; heading: number }

// What the globe can be told to do directly, rather than through props: a moving
// plane would otherwise re-render the component for every frame
export type GlobeHandle = {
  // Put the plane somewhere, or take it away with null
  setPlane: (plane: Plane | null) => void
}

function drawPlane(map: Map, plane: Plane | null) {
  map.getSource<GeoJSONSource>('plane')?.setData({
    type: 'FeatureCollection',
    features: plane === null ? [] : [{
      type: 'Feature',
      properties: { heading: plane.heading },
      geometry: { type: 'Point', coordinates: [plane.position.lon_decimal, plane.position.lat_decimal] },
    }],
  })
}

function addPlaneImage(map: Map) {
  const image = createPlaneImage()
  if (image !== null) {
    map.addImage('plane', image, { pixelRatio: planePixelRatio })
  }
}

const noRoute: GeoPoint[] = []

// The only component that uses MapLibre, to keep it out of the rest of the app
export default function MapLibreGlobeHostComponent({
  initialCenter,
  route = noRoute,
  ref,
}: {
  // Where the globe opens. Later changes are ignored, so the map is only created once
  initialCenter: GeoPoint
  // The line to draw, as points close enough together to look smooth. Any list
  // of points will do: it doesn't have to be a great circle
  route?: GeoPoint[]
  ref?: Ref<GlobeHandle>
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Map | null>(null)
  const initialCenterRef = useRef(initialCenter)
  const routeRef = useRef(route)
  const planeRef = useRef<Plane | null>(null)
  const [isUnsupported, setIsUnsupported] = useState(false)

  useImperativeHandle(ref, () => ({
    setPlane: (plane) => {
      planeRef.current = plane
      if (mapRef.current !== null) {
        drawPlane(mapRef.current, plane)
      }
    },
  }), [])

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
    map.on('style.load', () => {
      addPlaneImage(map)
      drawRoute(map, routeRef.current)
      drawPlane(map, planeRef.current)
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
