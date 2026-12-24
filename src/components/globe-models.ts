import type { Map } from 'maplibre-gl'
import {
  AmbientLight, Box3, DirectionalLight, EqualStencilFunc, Group, IncrementStencilOp, Mesh, MeshBasicMaterial,
  Scene, Vector3, type Camera, type Object3D, type Vector4, type WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { ThreeLayer, toScenePoint } from './globe-three-layer'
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

// The map layer that draws the models
export class ModelLayer extends ThreeLayer {
  readonly id = 'models'
  private models: GlobeModel[] = []
  private readonly templates = new globalThis.Map<string, Template | null>() // null while loading
  private readonly light = new DirectionalLight('white', 2.2)

  setModels(models: GlobeModel[]) {
    this.models = models
    models.forEach(({ url }) => this.load(url))
    this.map?.triggerRepaint()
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

  protected draw(map: Map, renderer: WebGLRenderer, camera: Camera, horizon: Vector4) {
    const toRadians = Math.PI / 180
    const viewer = new Vector3(horizon.x, horizon.y, horizon.z)
    const globeRadius = (512 * 2 ** map.getZoom()) / (2 * Math.PI) / Math.cos(map.getCenter().lat * toRadians)

    const solids = new Scene()
    const shadows = new Scene()
    this.models.forEach(({ url, position, rotation = 0, size }) => {
      const template = this.templates.get(url)
      const lon = position.lon_decimal * toRadians
      const up = new Vector3(...toScenePoint(position))
      if (!template || viewer.dot(up) + horizon.w < 0) {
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
    viewer.normalize()
    const viewUp = new Vector3(0, 1, 0).addScaledVector(viewer, -viewer.y).normalize()
    const viewRight = new Vector3().crossVectors(viewUp, viewer)
    this.light.position.set(0, 0, 0)
      .addScaledVector(viewer, 0.75).addScaledVector(viewRight, -0.35).addScaledVector(viewUp, 0.6)
    solids.add(this.light, new AmbientLight('white', 1.6))

    renderer.clear(false, true, true) // depth and stencil, not the globe already drawn
    renderer.render(shadows, camera)
    renderer.render(solids, camera)
  }
}
