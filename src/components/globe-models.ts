import type { CustomLayerInterface, CustomRenderMethodInput, Map } from 'maplibre-gl'
import {
  AmbientLight, Box3, Camera, DirectionalLight, EqualStencilFunc, Group, IncrementStencilOp, Matrix4, Mesh,
  MeshBasicMaterial, Scene, Vector3, WebGLRenderer, type Object3D,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { GeoPoint } from '../models/geo-types'

// A 3D model just above the globe, with its shadow. url: of a glTF file (.glb), whose
// up is y and forward is z, as is usual. size: its length in pixels, whatever the zoom.
// rotation: which way is forward, in degrees clockwise from north
export type GlobeModel = { url: string; position: GeoPoint; rotation?: number; size: number }

const height = 0.16 // above the ground, as a share of the size
const shadowHeight = 0.004

// Drawn at most once for each pixel, so the shadow is even where its parts overlap
const shadowMaterial = new MeshBasicMaterial({
  color: 'black',
  transparent: true,
  opacity: 0.22,
  depthTest: false,
  stencilWrite: true,
  stencilFunc: EqualStencilFunc,
  stencilRef: 0,
  stencilZPass: IncrementStencilOp,
})

// A loaded file, one unit long, ready to be copied for each model that uses it
type Template = { solid: Object3D; shadow: Object3D }

function toTemplate(loaded: Object3D): Template {
  const { min, max } = new Box3().setFromObject(loaded)
  loaded.scale.multiplyScalar(1 / (max.z - min.z))
  const solid = new Group().add(loaded)
  const shadow = solid.clone()
  shadow.traverse((part) => {
    if (part instanceof Mesh) {
      part.material = shadowMaterial
    }
  })
  return { solid, shadow }
}

// The map layer that draws the models, with three.js. It shares MapLibre's canvas
export class ModelLayer implements CustomLayerInterface {
  readonly id = 'models'
  readonly type = 'custom'
  private models: GlobeModel[] = []
  private map: Map | null = null
  private renderer: WebGLRenderer | null = null
  private readonly templates = new globalThis.Map<string, Template | null>() // null while loading
  private readonly camera = new Camera()
  private readonly light = new DirectionalLight('white', 2.2)

  setModels(models: GlobeModel[]) {
    this.models = models
    models.forEach(({ url }) => this.load(url))
    this.map?.triggerRepaint()
  }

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

  private load(url: string) {
    if (this.templates.has(url)) {
      return
    }
    this.templates.set(url, null)
    new GLTFLoader().loadAsync(url).then(
      ({ scene }) => {
        this.templates.set(url, toTemplate(scene))
        this.map?.triggerRepaint()
      },
      (e) => console.error(`Could not load the 3D model ${url}`, e),
    )
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, { defaultProjectionData }: CustomRenderMethodInput) {
    const { map, renderer } = this
    if (map === null || renderer === null) {
      return
    }
    const toRadians = Math.PI / 180

    // Here the globe is a ball of radius 1, with y to the North Pole and z to 0°N 0°E.
    // The clipping plane divides what the viewer can see of it from what is round the back
    const [x, y, z, distance] = defaultProjectionData.clippingPlane
    const horizon = new Vector3(x, y, z)
    const globeRadius = (512 * 2 ** map.getZoom()) / (2 * Math.PI) / Math.cos(map.getCenter().lat * toRadians)

    const solids = new Scene()
    const shadows = new Scene()
    this.models.forEach(({ url, position, rotation = 0, size }) => {
      const template = this.templates.get(url)
      const lat = position.lat_decimal * toRadians
      const lon = position.lon_decimal * toRadians
      const up = new Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon))
      if (!template || horizon.dot(up) + distance < 0) {
        return // not loaded yet, or round the back
      }
      const east = new Vector3(Math.cos(lon), 0, -Math.sin(lon))
      const forward = new Vector3().crossVectors(up, east).applyAxisAngle(up, -rotation * toRadians)
      const left = new Vector3().crossVectors(up, forward)
      const scale = size / globeRadius
      const place = (model: Object3D, above: number, thickness: number) => {
        model.matrixAutoUpdate = false
        model.matrix
          .makeBasis(left, up.clone().multiplyScalar(thickness), forward)
          .scale(new Vector3(scale, scale, scale))
          .setPosition(up.clone().multiplyScalar(1 + above * scale))
        return model
      }
      solids.add(place(template.solid.clone(), height, 1))
      shadows.add(place(template.shadow.clone(), shadowHeight, 0.0001))
    })
    if (solids.children.length === 0) {
      return
    }

    // Lit from the viewer's top left
    const viewer = horizon.normalize()
    const viewUp = new Vector3(0, 1, 0).addScaledVector(viewer, -viewer.y).normalize()
    const viewRight = new Vector3().crossVectors(viewUp, viewer)
    this.light.position.set(0, 0, 0)
      .addScaledVector(viewer, 0.75).addScaledVector(viewRight, -0.35).addScaledVector(viewUp, 0.6)
    solids.add(this.light, new AmbientLight('white', 1.6))

    this.camera.projectionMatrix = new Matrix4().fromArray(defaultProjectionData.mainMatrix)
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert()
    const { width, height: canvasHeight } = map.getCanvas()
    renderer.resetState()
    renderer.setViewport(0, 0, width, canvasHeight)
    renderer.clear(false, true, true) // depth and stencil, not the globe already drawn
    renderer.render(shadows, this.camera)
    renderer.render(solids, this.camera)
    renderer.resetState()
  }
}
