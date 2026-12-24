import type { Map } from 'maplibre-gl'
import { DoubleSide, Mesh, Scene, ShaderMaterial, SphereGeometry, Vector3, Vector4, type Camera, type WebGLRenderer } from 'three'
import { ThreeLayer, toScenePoint } from './globe-three-layer'
import type { GeoPoint } from '../models/geo-types'

const darkest = 0.7 // from 0, no different from day, to 1, solid

const vertexShader = `
  varying vec3 place;

  void main() {
    place = position;
    gl_Position = projectionMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  uniform vec3 sun;
  uniform vec4 horizon;
  varying vec3 place;

  void main() {
    if (dot(horizon.xyz, place) + horizon.w < 0.0) {
      discard; // round the back
    }
    float sunHeight = degrees(asin(clamp(dot(normalize(place), sun), -1.0, 1.0)));
    // Twilight: from sunset until the sun is 12° below the horizon
    float night = 1.0 - smoothstep(-12.0, 0.0, sunHeight);
    gl_FragColor = vec4(0.01, 0.02, 0.06, night * ${darkest.toFixed(2)});
  }
`

// The map layer that darkens the night side: a see-through shell around the globe
export class NightLayer extends ThreeLayer {
  readonly id = 'night'
  private readonly sun = new Vector3()
  private readonly horizon = new Vector4()
  private readonly material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { sun: { value: this.sun }, horizon: { value: this.horizon } },
    side: DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  private readonly shell = new Mesh(new SphereGeometry(1, 180, 90), this.material)
  private readonly scene = new Scene().add(this.shell)

  constructor() {
    super()
    this.shell.visible = false
    this.shell.frustumCulled = false
  }

  // Where the sun is overhead. Without one it is day everywhere
  setSun(place: GeoPoint | undefined) {
    this.shell.visible = place !== undefined
    if (place) {
      this.sun.set(...toScenePoint(place))
    }
    this.map?.triggerRepaint()
  }

  onRemove() {
    this.shell.geometry.dispose()
    this.material.dispose()
    super.onRemove()
  }

  protected draw(_map: Map, renderer: WebGLRenderer, camera: Camera, horizon: Vector4) {
    if (this.shell.visible) {
      this.horizon.copy(horizon)
      renderer.render(this.scene, camera)
    }
  }
}
