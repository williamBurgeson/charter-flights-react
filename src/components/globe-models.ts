import type { CustomLayerInterface, CustomRenderMethodInput, Map } from 'maplibre-gl'
import type { GeoPoint } from '../models/geo-types'

type Vector = [number, number, number]

// A 3D shape made of colored triangles. Its corners are x: right, y: forward and
// z: up, with a length of 1 drawn as long as the model's size. Colors are from 0 to 1
export type Mesh = { corners: [Vector, Vector, Vector]; color: Vector }[]

// A 3D shape just above the globe, with its shadow. size: in pixels, whatever the
// zoom. rotation: which way is forward, in degrees clockwise from north
export type GlobeModel = { mesh: Mesh; position: GeoPoint; rotation?: number; size: number }

const height = 0.16 // above the ground, as a share of the size
const shadowColor = 'vec4(0.0, 0.0, 0.0, 0.22)'

const vertexShader = `#version 300 es
in vec3 corner, normal, color;
uniform mat4 matrix;
uniform vec3 position, right, forward, up;
uniform float size;
uniform bool isShadow;
out vec3 facing, tint;
void main() {
  float z = isShadow ? 0.004 : corner.z + ${height};
  gl_Position = matrix * vec4(position + (right * corner.x + forward * corner.y + up * z) * size, 1.0);
  // All at one depth, so where parts of the shadow overlap only the first is drawn
  if (isShadow) gl_Position.z = 0.0;
  facing = right * normal.x + forward * normal.y + up * normal.z;
  tint = color;
}`

const fragmentShader = `#version 300 es
precision highp float;
in vec3 facing, tint;
uniform vec3 light, viewer;
uniform bool isShadow;
out vec4 color;
void main() {
  if (isShadow) { color = ${shadowColor}; return; }
  vec3 side = normalize(facing);
  if (dot(side, viewer) < 0.0) side = -side;
  float brightness = max(0.0, dot(side, light));
  color = vec4(min(vec3(1.0), tint * (0.62 + 0.5 * brightness)), 1.0);
}`

const subtract = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Vector, b: Vector): Vector =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const normalize = (v: Vector): Vector => {
  const length = Math.hypot(...v) || 1
  return [v[0] / length, v[1] / length, v[2] / length]
}
// The sum of some vectors, each times a number
const combine = (...parts: [Vector, number][]): Vector =>
  [0, 1, 2].map((i) => parts.reduce((sum, [v, times]) => sum + v[i] * times, 0)) as Vector

const numbersPerCorner = 9 // position, normal and color, three of each

function toBuffer(mesh: Mesh): Float32Array {
  return new Float32Array(mesh.flatMap(({ corners, color }) => {
    const [a, b, c] = corners
    const normal = normalize(cross(subtract(b, a), subtract(c, a)))
    return corners.flatMap((corner) => [...corner, ...normal, ...color])
  }))
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram {
  const program = gl.createProgram()
  const shaders: [number, string][] = [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]]
  shaders.forEach(([type, source]) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  })
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Could not prepare the globe's 3D models: ${gl.getProgramInfoLog(program)}`)
  }
  return program
}

type Shape = { vertices: WebGLVertexArrayObject; count: number }

// The map layer that draws the models. MapLibre has none of its own for 3D shapes
export class ModelLayer implements CustomLayerInterface {
  readonly id = 'models'
  readonly type = 'custom'
  private models: GlobeModel[] = []
  private map: Map | null = null
  private program: WebGLProgram | null = null
  private shapes = new globalThis.Map<Mesh, Shape>()

  setModels(models: GlobeModel[]) {
    this.models = models
    this.map?.triggerRepaint()
  }

  onAdd(map: Map, gl: WebGLRenderingContext | WebGL2RenderingContext) {
    this.map = map
    this.program = createProgram(gl as WebGL2RenderingContext)
  }

  onRemove() {
    this.map = null
    this.program = null
    this.shapes.clear()
  }

  // Sent to the graphics card once for each shape
  private shapeOf(gl: WebGL2RenderingContext, program: WebGLProgram, mesh: Mesh): Shape {
    const existing = this.shapes.get(mesh)
    if (existing !== undefined) {
      return existing
    }
    const vertices = gl.createVertexArray()
    gl.bindVertexArray(vertices)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, toBuffer(mesh), gl.STATIC_DRAW)
    const bytes = Float32Array.BYTES_PER_ELEMENT
    ;['corner', 'normal', 'color'].forEach((name, i) => {
      const location = gl.getAttribLocation(program, name)
      gl.enableVertexAttribArray(location)
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, numbersPerCorner * bytes, i * 3 * bytes)
    })
    const shape = { vertices, count: mesh.length * 3 }
    this.shapes.set(mesh, shape)
    return shape
  }

  render(context: WebGLRenderingContext | WebGL2RenderingContext, { defaultProjectionData }: CustomRenderMethodInput) {
    const { map, program } = this
    if (map === null || program === null || this.models.length === 0) {
      return
    }
    const gl = context as WebGL2RenderingContext
    const uniform = (name: string) => gl.getUniformLocation(program, name)
    const toRadians = Math.PI / 180

    // Here the globe is a ball of radius 1, with y to the North Pole and z to 0°N 0°E.
    // The clipping plane divides what the viewer can see of it from what is round the back
    const [x, y, z, distance] = defaultProjectionData.clippingPlane
    const viewer = normalize([x, y, z])
    const north: Vector = [0, 1, 0]
    const viewUp = normalize(combine([north, 1], [viewer, -viewer[1]]))
    const viewRight = cross(viewUp, viewer)
    const globeRadius = (512 * 2 ** map.getZoom()) / (2 * Math.PI) / Math.cos(map.getCenter().lat * toRadians)

    gl.useProgram(program)
    gl.uniformMatrix4fv(uniform('matrix'), false, defaultProjectionData.mainMatrix)
    gl.uniform3fv(uniform('viewer'), viewer)
    // Lit from the viewer's top left
    gl.uniform3fv(uniform('light'), normalize(combine([viewer, 0.75], [viewRight, -0.35], [viewUp, 0.6])))
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.disable(gl.STENCIL_TEST)
    gl.disable(gl.CULL_FACE)
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.depthRange(0, 1)
    gl.depthFunc(gl.LESS)

    this.models.forEach(({ mesh, position, rotation = 0, size }) => {
      const lat = position.lat_decimal * toRadians
      const lon = position.lon_decimal * toRadians
      const up: Vector = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]
      if (up[0] * x + up[1] * y + up[2] * z + distance < 0) {
        return // round the back
      }
      const localEast: Vector = [Math.cos(lon), 0, -Math.sin(lon)]
      const localNorth: Vector = [-Math.sin(lat) * Math.sin(lon), Math.cos(lat), -Math.sin(lat) * Math.cos(lon)]
      const turn = rotation * toRadians
      gl.uniform3fv(uniform('position'), up)
      gl.uniform3fv(uniform('up'), up)
      gl.uniform3fv(uniform('forward'), combine([localNorth, Math.cos(turn)], [localEast, Math.sin(turn)]))
      gl.uniform3fv(uniform('right'), combine([localEast, Math.cos(turn)], [localNorth, -Math.sin(turn)]))
      gl.uniform1f(uniform('size'), size / globeRadius)

      const shape = this.shapeOf(gl, program, mesh)
      gl.bindVertexArray(shape.vertices)
      ;[true, false].forEach((isShadow) => {
        gl.clear(gl.DEPTH_BUFFER_BIT)
        gl.uniform1i(uniform('isShadow'), isShadow ? 1 : 0)
        gl.drawArrays(gl.TRIANGLES, 0, shape.count)
      })
    })
    gl.bindVertexArray(null)
  }
}
