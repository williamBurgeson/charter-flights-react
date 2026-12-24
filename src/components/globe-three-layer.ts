import type { CustomLayerInterface, CustomRenderMethodInput, Map } from 'maplibre-gl'
import { Camera, Matrix4, Vector4, WebGLRenderer } from 'three'
import { toSpherePoint } from '../utils/great-circle'
import type { GeoPoint } from '../models/geo-types'

// Where a place is for three.js: on a ball of radius 1, with y to the North Pole
// and z to 0°N 0°E, as MapLibre has it
export function toScenePoint(place: GeoPoint): [number, number, number] {
  const { x, y, z } = toSpherePoint(place)
  return [y, z, x]
}

// A map layer drawn with three.js, on MapLibre's own canvas
export abstract class ThreeLayer implements CustomLayerInterface {
  readonly type = 'custom'
  abstract readonly id: string
  protected map: Map | null = null
  private renderer: WebGLRenderer | null = null
  private readonly camera = new Camera()

  // horizon: a plane between what the viewer can see of the globe and what is
  // round the back. xyz points to the viewer, and w is the distance
  protected abstract draw(map: Map, renderer: WebGLRenderer, camera: Camera, horizon: Vector4): void

  onAdd(map: Map, gl: WebGLRenderingContext | WebGL2RenderingContext) {
    this.map = map
    this.renderer = new WebGLRenderer({ canvas: map.getCanvas(), context: gl as WebGL2RenderingContext })
    this.renderer.autoClear = false
  }

  onRemove() {
    this.renderer?.dispose()
    this.renderer = null
    this.map = null
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, { defaultProjectionData }: CustomRenderMethodInput) {
    const { map, renderer, camera } = this
    if (map === null || renderer === null) {
      return
    }
    camera.projectionMatrix = new Matrix4().fromArray(defaultProjectionData.mainMatrix)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    const { width, height } = map.getCanvas()
    renderer.resetState()
    renderer.setViewport(0, 0, width, height)
    this.draw(map, renderer, camera, new Vector4(...defaultProjectionData.clippingPlane))
    renderer.resetState()
  }
}
