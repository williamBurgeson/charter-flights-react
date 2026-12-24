import type { MarkerImage } from '../MapLibreGlobeHostComponent'

// The plane seen from above, pointing up, on a 24 x 24 grid
const planeShape =
  'M12 1c-1 0-1.6 1-1.6 2.5V9L2 14v2l8.4-2.5V19L8 21v1.4l4-1.2 4 1.2V21l-2.4-2v-5.5L22 16v-2l-8.4-5V3.5C13.6 2 13 1 12 1z'

const planeSize = 36 // on screen, in pixels
const planePixelRatio = 2 // drawn at twice the size, to stay sharp

// Red, to stand out from the route, with a white edge to stand out from the map
export function createPlaneImage(): MarkerImage | null {
  const size = planeSize * planePixelRatio
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context === null) {
    return null
  }
  context.scale(size / 24, size / 24)
  const path = new Path2D(planeShape)
  context.fillStyle = '#ff3b30'
  context.fill(path)
  context.strokeStyle = '#ffffff'
  context.lineWidth = 0.7
  context.stroke(path)
  return { name: 'plane', data: context.getImageData(0, 0, size, size), pixelRatio: planePixelRatio }
}
