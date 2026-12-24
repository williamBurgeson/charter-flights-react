import type { Mesh } from '../globe-models'

type Point = Mesh[number]['corners'][number]
type Color = Mesh[number]['color']

const RED: Color = [0.93, 0.16, 0.13]
const WHITE: Color = [0.97, 0.97, 0.98]
const GLASS: Color = [0.12, 0.16, 0.22]

function fourSided(a: Point, b: Point, c: Point, d: Point, color: Color): Mesh {
  return [{ corners: [a, b, c], color }, { corners: [a, c, d], color }]
}

// Points in a circle facing forwards, y along the plane
function ring(count: number, x: number, y: number, z: number, radius: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count
    return [x + radius * Math.cos(angle), y, z + radius * Math.sin(angle)]
  })
}

// A tube through some rings of the same number of points. colorOf: by which section
// it is along the tube, and how near the top (1) or bottom (-1)
function tube(rings: Point[][], colorOf: (section: number, height: number) => Color): Mesh {
  return rings.slice(1).flatMap((next, section) => next.flatMap((_, i) => {
    const j = (i + 1) % next.length
    const height = Math.sin((2 * Math.PI * (i + 0.5)) / next.length)
    return fourSided(rings[section][i], next[i], next[j], rings[section][j], colorOf(section, height))
  }))
}

// A flat piece such as a wing, from its four corners and half its thickness
function panel(corners: [Point, Point, Point, Point], half: Point, color: Color): Mesh {
  const shifted = (sign: number) => corners.map((p) => p.map((n, i) => n + half[i] * sign) as Point)
  const top = shifted(1)
  const bottom = shifted(-1)
  return [
    ...fourSided(top[0], top[1], top[2], top[3], color),
    ...fourSided(bottom[3], bottom[2], bottom[1], bottom[0], color),
    ...top.flatMap((_, i) => fourSided(top[i], bottom[i], bottom[(i + 1) % 4], top[(i + 1) % 4], color)),
  ]
}

// From nose to tail: how far along, the radius, and how high
const bodyShape = [
  [0.5, 0.006, -0.012], [0.47, 0.03, -0.008], [0.42, 0.047, -0.003], [0.34, 0.058, 0],
  [-0.2, 0.058, 0], [-0.34, 0.042, 0.012], [-0.46, 0.018, 0.028], [-0.5, 0.006, 0.032],
]
const body = tube(bodyShape.map(([y, radius, z]) => ring(12, 0, y, z, radius)), (section, height) => {
  if (section === 1 && height > 0.45) return GLASS // the cockpit window
  if (section >= 5) return RED // the tail
  return height > -0.3 || section === 0 ? WHITE : RED
})

// The wing, wing tip, tailplane and engine on one side: 1 for the right, -1 for the left
function side(x: number): Mesh {
  const engineShape = [[0.1, 0.026], [0.07, 0.03], [-0.02, 0.024], [-0.05, 0.012]]
  const engine = engineShape.map(([y, radius]) => ring(8, 0.165 * x, y, -0.045, radius))
  const intake = engine[0].slice(1, -1).map((point, i) => ({
    corners: [engine[0][0], point, engine[0][i + 2]] as Mesh[number]['corners'],
    color: GLASS,
  }))
  return [
    ...panel([[0.03 * x, 0.13, -0.02], [0.47 * x, -0.14, 0.035], [0.47 * x, -0.21, 0.035], [0.03 * x, -0.1, -0.02]],
      [0, 0, 0.008], RED),
    ...panel([[0.47 * x, -0.14, 0.035], [0.485 * x, -0.19, 0.085], [0.485 * x, -0.225, 0.085], [0.47 * x, -0.21, 0.035]],
      [0.004, 0, 0], WHITE),
    ...panel([[0.02 * x, -0.36, 0.02], [0.18 * x, -0.45, 0.045], [0.18 * x, -0.5, 0.045], [0.02 * x, -0.47, 0.03]],
      [0, 0, 0.006], RED),
    ...tube(engine, () => WHITE),
    ...intake,
  ]
}

const fin = panel([[0, -0.33, 0.045], [0, -0.46, 0.21], [0, -0.53, 0.21], [0, -0.48, 0.045]], [0.007, 0, 0], RED)

// A small airliner, white with red wings and tail
export const planeMesh: Mesh = [...body, ...side(1), ...side(-1), ...fin]
