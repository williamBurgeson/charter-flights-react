import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { AttributionControl, Map, NavigationControl, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import './MapLibreGlobeHostComponent.css'
import { LineLayer, type GlobeLine } from './globe-lines'
import { ModelLayer, type GlobeModel } from './globe-models'
import { NightLayer } from './globe-night'
import { globeStyle, namesLayerId } from './globe-style'
import type { GeoPoint } from '../models/geo-types'

setWorkerUrl(workerUrl)

// Where to look. radius: how much to fit in around the center, in degrees around
// the globe, up to 90 for the whole globe
export type GlobeView = { center: GeoPoint; radius: number }

const wholeGlobeShare = 0.9 // of the container's width or height, whichever is smaller
const glideMilliseconds = 2500
const extraMillisecondsPerZoom = 500 // each zoom level is twice as close
const longestLoadMilliseconds = 8000 // in case some of the map never comes

// MapLibre's zoom for a view. Its camera is 1.5 container heights from the globe's
// surface, and the same zoom draws a larger globe the further north or south the center
function zoomFor({ center, radius }: GlobeView, container: HTMLElement): number {
  const toRadians = Math.PI / 180
  const camera = container.clientHeight * 1.5
  const edge = (Math.min(container.clientWidth, container.clientHeight) * wholeGlobeShare) / 2
  // The globe's own radius in pixels, for all of it to fit...
  const wholeGlobe = (edge * edge + edge * Math.hypot(edge, camera)) / camera
  // ...and for just the view's radius to fit. No smaller than the whole globe
  const angle = Math.max(radius, 0.1) * toRadians
  const viewOnly = (edge * camera) / (camera * Math.sin(angle) - edge * (1 - Math.cos(angle)))
  const globeRadius = Math.max(wholeGlobe, viewOnly)
  return Math.log2((globeRadius * 2 * Math.PI * Math.cos(center.lat_decimal * toRadians)) / 512)
}

function cameraFor(map: Map, view: GlobeView) {
  return {
    center: [view.center.lon_decimal, view.center.lat_decimal] as [number, number],
    zoom: zoomFor(view, map.getContainer()),
  }
}

// Whether the globe is at a view already, near enough that a glide wouldn't be seen
function isAt(map: Map, view: GlobeView): boolean {
  const { center, zoom } = cameraFor(map, view)
  const centerOnScreen = map.project(center)
  const { clientWidth, clientHeight } = map.getContainer()
  return Math.abs(map.getZoom() - zoom) < 0.01 &&
    Math.hypot(centerOnScreen.x - clientWidth / 2, centerOnScreen.y - clientHeight / 2) < 2
}

// Turn and zoom smoothly to a view. The user can take over at any time by dragging,
// and MapLibre goes straight there if their device is set to reduce motion
function glideTo(map: Map, view: GlobeView) {
  const camera = cameraFor(map, view)
  map.easeTo({
    ...camera,
    duration: glideMilliseconds + extraMillisecondsPerZoom * Math.abs(camera.zoom - map.getZoom()),
    easing: (t) => (1 - Math.cos(Math.PI * t)) / 2, // slow at both ends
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

// What the globe can be told to do directly, rather than through props
export type GlobeHandle = {
  // Draw these in place of the markers in the props, until those change. For
  // animation: new props would re-render the component for every frame
  drawMarkers: (markers: GlobeMarker[]) => void
  // The same for the models
  drawModels: (models: GlobeModel[]) => void
  // And for where the sun is
  drawSun: (sun: GeoPoint) => void
  // Go straight to a view, e.g. for each frame of an animation
  jumpTo: (view: GlobeView) => void
  // Glide to a view once the globe has loaded, or not if already there. Done on
  // arrival, or if the user takes over
  glideTo: (view: GlobeView) => Promise<void>
}

const noLines: GlobeLine[] = []
const noMarkers: GlobeMarker[] = []
const noModels: GlobeModel[] = []

// The only component that uses MapLibre, to keep it out of the rest of the app
export default function MapLibreGlobeHostComponent({
  initialCenter,
  lines = noLines,
  markers = noMarkers,
  models = noModels,
  sun,
  onUserMove,
  onClick,
  ref,
}: {
  // Where the globe opens. Later changes are ignored, so the map is only created once
  initialCenter: GeoPoint
  // Keep these arrays stable (state or memo), as a new one is drawn again
  lines?: GlobeLine[]
  markers?: GlobeMarker[]
  models?: GlobeModel[]
  // Where the sun is overhead, to darken the night side. Without it, it is day everywhere
  sun?: GeoPoint
  // The user has taken hold of the globe, to turn or zoom it
  onUserMove?: () => void
  // A click or tap, not the end of a drag
  onClick?: () => void
  ref?: Ref<GlobeHandle>
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const creditsRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Map | null>(null)
  const initialCenterRef = useRef(initialCenter)
  const nightLayerRef = useRef<NightLayer | null>(null)
  const sunRef = useRef(sun)
  const lineLayerRef = useRef<LineLayer | null>(null)
  const linesRef = useRef(lines)
  const markersRef = useRef(markers)
  const modelLayerRef = useRef<ModelLayer | null>(null)
  const modelsRef = useRef(models)
  const hasLoadedRef = useRef(false)
  // Waiting for the globe to load. Not for one map in particular, as React's strict
  // mode creates the map, throws it away and creates another
  const onLoadRef = useRef<(() => void)[]>([])
  const onUserMoveRef = useRef(onUserMove)
  const onClickRef = useRef(onClick)
  const [isUnsupported, setIsUnsupported] = useState(false)

  useImperativeHandle(ref, () => ({
    drawMarkers: (newMarkers) => {
      markersRef.current = newMarkers
      if (mapRef.current !== null) {
        drawMarkers(mapRef.current, newMarkers)
      }
    },
    drawModels: (newModels) => {
      modelsRef.current = newModels
      modelLayerRef.current?.setModels(newModels)
    },
    drawSun: (newSun) => {
      sunRef.current = newSun
      nightLayerRef.current?.setSun(newSun)
    },
    jumpTo: (newView) => {
      if (mapRef.current !== null) {
        mapRef.current.jumpTo(cameraFor(mapRef.current, newView))
      }
    },
    glideTo: async (newView) => {
      if (!hasLoadedRef.current) {
        await new Promise<void>((resolve) => {
          onLoadRef.current.push(resolve)
          setTimeout(resolve, longestLoadMilliseconds)
        })
      }
      const map = mapRef.current
      if (map === null || isAt(map, newView)) {
        return
      }
      glideTo(map, newView)
      if (map.isMoving()) {
        await map.once('moveend')
      }
    },
  }), [])

  useEffect(() => {
    onUserMoveRef.current = onUserMove
    onClickRef.current = onClick
  }, [onUserMove, onClick])

  useEffect(() => {
    sunRef.current = sun
    nightLayerRef.current?.setSun(sun)
  }, [sun])

  useEffect(() => {
    linesRef.current = lines
    lineLayerRef.current?.setLines(lines)
  }, [lines])

  useEffect(() => {
    markersRef.current = markers
    if (mapRef.current !== null) {
      drawMarkers(mapRef.current, markers)
    }
  }, [markers])

  useEffect(() => {
    modelsRef.current = models
    modelLayerRef.current?.setModels(models)
  }, [models])

  useEffect(() => {
    if (containerRef.current === null) {
      return
    }
    const center = initialCenterRef.current
    let map: Map
    try {
      map = new Map({
        container: containerRef.current,
        style: globeStyle,
        center: [center.lon_decimal, center.lat_decimal],
        zoom: zoomFor({ center, radius: 90 }, containerRef.current),
        canvasContextAttributes: { antialias: true }, // smooth edges on the models
        attributionControl: false, // see below
      })
    } catch (e) {
      // MapLibre throws if the browser has no WebGL
      console.error('Could not create the globe', e)
      setIsUnsupported(true)
      return
    }
    map.addControl(new NavigationControl())
    // The map credits go under the globe, where they don't cover any of it
    const credits = new AttributionControl({ compact: false })
    creditsRef.current?.append(credits.onAdd(map))
    // The container's own events: MapLibre's drag events can be missed while the
    // globe is being moved every frame
    const container = map.getContainer()
    const handleUserMove = () => onUserMoveRef.current?.()
    const userMoveEvents = ['pointerdown', 'wheel', 'keydown']
    userMoveEvents.forEach((name) => container.addEventListener(name, handleUserMove, { passive: true }))
    map.on('style.load', () => {
      const nightLayer = new NightLayer()
      nightLayer.setSun(sunRef.current)
      map.addLayer(nightLayer, namesLayerId)
      nightLayerRef.current = nightLayer
      const lineLayer = new LineLayer()
      lineLayer.setLines(linesRef.current)
      map.addLayer(lineLayer, namesLayerId)
      lineLayerRef.current = lineLayer
      drawMarkers(map, markersRef.current)
      const modelLayer = new ModelLayer()
      modelLayer.setModels(modelsRef.current)
      map.addLayer(modelLayer)
      modelLayerRef.current = modelLayer
    })
    map.once('load', () => {
      hasLoadedRef.current = true
      onLoadRef.current.forEach((resolve) => resolve())
      onLoadRef.current = []
    })
    map.on('click', () => onClickRef.current?.())
    mapRef.current = map
    return () => {
      mapRef.current = null
      nightLayerRef.current = null
      lineLayerRef.current = null
      modelLayerRef.current = null
      hasLoadedRef.current = false
      userMoveEvents.forEach((name) => container.removeEventListener(name, handleUserMove))
      credits.onRemove()
      map.remove()
    }
  }, [])

  if (isUnsupported) {
    return <p>Sorry, this browser can't show the globe.</p>
  }

  return (
    <>
      <div ref={containerRef} className="maplibre-globe-container" />
      <div ref={creditsRef} className="maplibre-globe-credits" />
    </>
  )
}
