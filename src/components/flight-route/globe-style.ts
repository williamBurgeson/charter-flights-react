import type { StyleSpecification } from 'maplibre-gl'

// The globe's look: OpenFreeMap's map data (OpenMapTiles layers), drawn in our
// own plain colours. The land is the background, with the sea and ice on top.
// The map credits come with the tiles, and MapLibre shows them
export const globeStyle: StyleSpecification = {
  version: 8,
  projection: { type: 'globe' },
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    world: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
  },
  layers: [
    {
      id: 'land',
      type: 'background',
      paint: { 'background-color': '#7fae72' },
    },
    {
      id: 'ice',
      type: 'fill',
      source: 'world',
      'source-layer': 'landcover',
      filter: ['==', ['get', 'class'], 'ice'],
      paint: { 'fill-color': '#f4f8fb', 'fill-antialias': false },
    },
    {
      id: 'water',
      type: 'fill',
      source: 'world',
      'source-layer': 'water',
      filter: ['!=', ['get', 'brunnel'], 'tunnel'],
      paint: { 'fill-color': '#2b6ca3' },
    },
    {
      id: 'country-borders',
      type: 'line',
      source: 'world',
      'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
      paint: { 'line-color': '#4d7a45', 'line-width': 0.8 },
    },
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
  ],
}
