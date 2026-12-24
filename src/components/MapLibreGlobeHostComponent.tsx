import { useEffect, useRef, useState } from 'react'
import { Map, NavigationControl, setWorkerUrl } from 'maplibre-gl'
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

// The only component that uses MapLibre, to keep it out of the rest of the app
export default function MapLibreGlobeHostComponent({
  initialCenter,
}: {
  // Where the globe opens. Later changes are ignored, so the map is only created once
  initialCenter: GeoPoint
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const initialCenterRef = useRef(initialCenter)
  const [isUnsupported, setIsUnsupported] = useState(false)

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
    return () => map.remove()
  }, [])

  if (isUnsupported) {
    return <p>Sorry, this browser can't show the globe.</p>
  }

  return <div ref={containerRef} className="maplibre-globe-container" />
}
