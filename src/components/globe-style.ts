import type { LayerSpecification, SourceSpecification, StyleSpecification } from 'maplibre-gl'

const land: LayerSpecification = {
  id: 'land',
  type: 'background',
  paint: { 'background-color': '#7fae72' },
}
const ice: LayerSpecification = {
  id: 'ice',
  type: 'fill',
  source: 'world',
  'source-layer': 'landcover',
  filter: ['==', ['get', 'class'], 'ice'],
  paint: { 'fill-color': '#f4f8fb', 'fill-antialias': false },
}
const water: LayerSpecification = {
  id: 'water',
  type: 'fill',
  source: 'world',
  'source-layer': 'water',
  filter: ['!=', ['get', 'brunnel'], 'tunnel'],
  paint: { 'fill-color': '#2b6ca3' },
}

// Brightens the sea in a dark picture, leaving the land alone. strength: from 0, just
// the picture, to 1, flat colour
const seaTint = { color: '#3c82be', strength: 0.5 }
const seaTintLayer: LayerSpecification = {
  ...water,
  id: 'sea-tint',
  paint: { 'fill-color': seaTint.color, 'fill-opacity': seaTint.strength, 'fill-antialias': false },
}

// MapLibre tints the sea twice beyond 85° north, where its maps end, which shows as a
// paler disc. This covers it in one solid colour, to match the tinted sea around it
const seaByNorthPole = '#040414' // sampled from Blue Marble
const northPole: SourceSpecification = {
  type: 'geojson',
  data: {
    type: 'Polygon',
    coordinates: [[[-180, 85], [180, 85], [180, 85.0511], [-180, 85.0511], [-180, 85]]],
  },
}
const northPoleLayer: LayerSpecification = {
  id: 'north-pole',
  type: 'fill',
  source: 'northPole',
  paint: {
    'fill-color': ['interpolate', ['linear'], seaTint.strength, 0, seaByNorthPole, 1, seaTint.color],
    'fill-antialias': false,
  },
}

type Surface = { picture: SourceSpecification; layers: LayerSpecification[]; borderColor: string }

const surfaces = {
  // Vegetation and relief, as in an atlas. Only goes up to zoom 6, so it fades
  // into the plain land colour from there
  naturalEarth: {
    picture: {
      type: 'raster',
      tiles: ['https://tiles.openfreemap.org/natural_earth/ne2sr/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 6,
      attribution: 'Natural Earth',
    },
    layers: [
      land,
      {
        id: 'picture',
        type: 'raster',
        source: 'picture',
        maxzoom: 8,
        paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 6, 1, 8, 0] },
      },
      ice,
      water,
    ],
    borderColor: '#4d7a45',
  },
  // Satellite imagery, covering our own land, ice and water. Those only show if
  // NASA's pictures don't load. Note its tiles are {y}/{x}, not {x}/{y}
  blueMarble: {
    picture: {
      type: 'raster',
      tiles: [
        'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
      ],
      tileSize: 256,
      maxzoom: 8,
      attribution: 'Imagery: NASA GIBS',
    },
    layers: [land, ice, water, { id: 'picture', type: 'raster', source: 'picture' }, seaTintLayer, northPoleLayer],
    borderColor: 'rgba(255, 255, 255, 0.45)',
  },
} satisfies Record<string, Surface>

// TRIAL: switch between surfaces.naturalEarth and surfaces.blueMarble
const surface: Surface = surfaces.blueMarble

const roundEnds = { 'line-cap': 'round', 'line-join': 'round' } as const

// Lines have their own color, width and glow. A glowing one is a bright tube: a
// wide soft glow, a tighter bright one, and a nearly white core as wide as asked
const lineLayers: LayerSpecification[] = [
  {
    id: 'lines-glow',
    type: 'line',
    source: 'lines',
    filter: ['get', 'glow'],
    layout: roundEnds,
    paint: {
      'line-color': ['get', 'color'],
      'line-width': ['*', 8, ['get', 'width']],
      'line-blur': ['*', 7, ['get', 'width']],
      'line-opacity': 0.6,
    },
  },
  {
    id: 'lines-edge',
    type: 'line',
    source: 'lines',
    filter: ['get', 'glow'],
    layout: roundEnds,
    paint: {
      'line-color': ['get', 'color'],
      'line-width': ['*', 3, ['get', 'width']],
      'line-blur': ['*', 1.5, ['get', 'width']],
    },
  },
  {
    id: 'lines-core',
    type: 'line',
    source: 'lines',
    layout: roundEnds,
    paint: {
      // How far from the line's color (0) to white (1)
      'line-color': [
        'interpolate', ['linear'], ['case', ['get', 'glow'], 0.9, 0],
        0, ['to-color', ['get', 'color']],
        1, '#ffffff',
      ],
      'line-width': ['get', 'width'],
    },
  },
]

const markerLayer: LayerSpecification = {
  id: 'markers',
  type: 'symbol',
  source: 'markers',
  layout: {
    'icon-image': ['get', 'image'],
    'icon-rotate': ['get', 'rotation'],
    // Lies flat on the globe, so the rotation is from true north
    'icon-rotation-alignment': 'map',
    'icon-pitch-alignment': 'map',
    // Always shown, even over a city name
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
  },
}

// The globe's look: a picture of the Earth's surface, with borders and names
// from OpenFreeMap's map data (OpenMapTiles layers) in our own colours.
// MapLibre shows the map credits
export const globeStyle: StyleSpecification = {
  version: 8,
  // A globe however far the user zooms in ('globe' turns flat, close up)
  projection: { type: 'vertical-perspective' },
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    world: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
    picture: surface.picture,
    northPole,
    // Empty until the globe is given lines and markers
    lines: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    markers: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  },
  layers: [
    ...surface.layers,
    {
      id: 'country-borders',
      type: 'line',
      source: 'world',
      'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
      paint: { 'line-color': surface.borderColor, 'line-width': 0.8 },
    },
    ...lineLayers,
    {
      id: 'cities',
      type: 'symbol',
      source: 'world',
      'source-layer': 'place',
      minzoom: 4,
      filter: ['==', ['get', 'class'], 'city'],
      layout: {
        'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 12,
        // The most important first, where there isn't room for them all
        'symbol-sort-key': ['coalesce', ['get', 'rank'], 100],
      },
      paint: { 'text-color': '#1f2d1c', 'text-halo-color': '#ffffff', 'text-halo-width': 1.2 },
    },
    markerLayer,
  ],
}
