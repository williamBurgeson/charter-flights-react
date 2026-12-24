import type { Map } from 'maplibre-gl'
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, Scene, ShaderMaterial, Vector2, Vector4,
  type Camera, type WebGLRenderer,
} from 'three'
import { ThreeLayer, toScenePoint } from './globe-three-layer'
import type { GeoPoint } from '../models/geo-types'

// A line on the globe, anywhere on it: MapLibre's own lines can't go beyond 85° north or
// south. points: close enough together to look smooth, as they are joined by straight lines
// width: in pixels, not counting the glow
export type GlobeLine = { points: GeoPoint[]; color: string; width: number; glow?: boolean }

const glowWidth = 8 // times the line's own width

// A ribbon along the line, always facing the viewer. Each point becomes two corners,
// one on either side. The graphics card moves them apart, to keep the width in pixels
const vertexShader = `
  attribute vec3 before;
  attribute vec3 after;
  attribute vec2 corner; // x: past the end (-1 or 1) or not (0), y: which side
  uniform vec2 screen;
  uniform float reach;
  varying vec2 offset; // from the line, in pixels
  varying vec3 place;

  vec2 toPixels(vec4 clip) {
    return clip.xy / clip.w * screen / 2.0;
  }

  void main() {
    vec4 clip = projectionMatrix * vec4(position, 1.0);
    vec2 along = normalize(
      toPixels(projectionMatrix * vec4(after, 1.0)) - toPixels(projectionMatrix * vec4(before, 1.0)));
    offset = corner * reach;
    clip.xy += (along * offset.x + vec2(-along.y, along.x) * offset.y) * 2.0 / screen * clip.w;
    place = position;
    gl_Position = clip;
  }
`

// A glowing line is a bright tube: a wide soft glow, a tighter bright one, and a
// nearly white core as wide as asked. Measuring from the line itself rounds the ends
const fragmentShader = `
  uniform vec3 color;
  uniform float width;
  uniform bool glow;
  uniform float pixel; // the size of a real one, for smooth edges
  uniform vec4 horizon;
  varying vec2 offset;
  varying vec3 place;

  void main() {
    if (dot(horizon.xyz, place) + horizon.w < 0.0) {
      discard; // round the back
    }
    float fromLine = length(offset);
    float core = clamp((width / 2.0 - fromLine) / pixel + 0.5, 0.0, 1.0);
    float bright = glow ? clamp(1.0 - fromLine / (1.5 * width), 0.0, 1.0) : 0.0;
    float soft = glow ? 0.35 * clamp(1.0 - fromLine / (${(glowWidth / 2).toFixed(1)} * width), 0.0, 1.0) : 0.0;
    vec3 coreColor = glow ? mix(color, vec3(1.0), 0.9) : color;
    float around = bright + soft * (1.0 - bright);
    gl_FragColor = vec4(mix(color * around, coreColor, core), mix(around, 1.0, core));
  }
`

function toGeometry(points: GeoPoint[]): BufferGeometry {
  const places = points.map(toScenePoint)
  const last = places.length - 1
  const position: number[] = []
  const before: number[] = []
  const after: number[] = []
  const corner: number[] = []
  const addCorners = (i: number, pastEnd: number) => {
    [-1, 1].forEach((side) => {
      position.push(...places[i])
      before.push(...places[Math.max(i - 1, 0)])
      after.push(...places[Math.min(i + 1, last)])
      corner.push(pastEnd, side)
    })
  }
  addCorners(0, -1)
  places.forEach((_, i) => addCorners(i, 0))
  addCorners(last, 1)

  const triangles: number[] = []
  for (let i = 0; i < position.length / 3 - 2; i += 2) {
    triangles.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(position, 3))
    .setAttribute('before', new Float32BufferAttribute(before, 3))
    .setAttribute('after', new Float32BufferAttribute(after, 3))
    .setAttribute('corner', new Float32BufferAttribute(corner, 2))
    .setIndex(triangles)
}

// The map layer that draws the lines
export class LineLayer extends ThreeLayer {
  readonly id = 'lines'
  private meshes: Mesh<BufferGeometry, ShaderMaterial>[] = []
  private scene = new Scene()
  // The same for all the lines, and set for every frame
  private readonly shared = {
    screen: { value: new Vector2() },
    pixel: { value: 1 },
    horizon: { value: new Vector4() },
  }

  setLines(lines: GlobeLine[]) {
    this.clear()
    this.meshes = lines.filter(({ points }) => points.length > 1).map(({ points, color, width, glow = false }) => {
      const material = new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          ...this.shared,
          color: { value: new Color(color).convertLinearToSRGB() }, // as it is on the page
          width: { value: width },
          glow: { value: glow },
          reach: { value: glow ? (width * glowWidth) / 2 : width / 2 + 1 },
        },
        side: DoubleSide,
        transparent: true,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
      })
      const mesh = new Mesh(toGeometry(points), material)
      mesh.frustumCulled = false
      return mesh
    })
    this.scene = new Scene()
    this.meshes.forEach((mesh) => this.scene.add(mesh))
    this.map?.triggerRepaint()
  }

  onRemove() {
    this.clear()
    super.onRemove()
  }

  private clear() {
    this.meshes.forEach(({ geometry, material }) => {
      geometry.dispose()
      material.dispose()
    })
    this.meshes = []
  }

  protected draw(map: Map, renderer: WebGLRenderer, camera: Camera, horizon: Vector4) {
    const { width, clientWidth, clientHeight } = map.getCanvas()
    this.shared.screen.value.set(clientWidth, clientHeight)
    this.shared.pixel.value = clientWidth / width
    this.shared.horizon.value.copy(horizon)
    renderer.render(this.scene, camera)
  }
}
