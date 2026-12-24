import './AcknowledgementsPage.css'

type Acknowledgement = { name: string; url?: string; description: string }

const SECTIONS: { title: string; items: Acknowledgement[] }[] = [
  {
    title: 'Maps and imagery',
    items: [
      { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', description: 'map data © OpenStreetMap contributors, under the Open Database License. Also the airport map pictures' },
      { name: 'OpenFreeMap', url: 'https://openfreemap.org', description: 'hosting of the globe\'s map data' },
      { name: 'OpenMapTiles', url: 'https://openmaptiles.org', description: 'the layout of the globe\'s map data, © OpenMapTiles' },
      { name: 'NASA GIBS', url: 'https://www.earthdata.nasa.gov/gibs', description: 'Blue Marble satellite imagery, from NASA\'s Global Imagery Browse Services' },
      { name: 'Natural Earth', url: 'https://www.naturalearthdata.com', description: 'relief and vegetation picture (public domain)' },
    ],
  },
  {
    title: 'Airports and time zones',
    items: [
      { name: 'OurAirports', url: 'https://ourairports.com/data/', description: 'airport data (public domain)' },
      { name: 'OpenFlights', url: 'https://openflights.org/data', description: 'airport data, used for checking, under the Open Database License' },
      { name: 'Unicode CLDR', url: 'https://cldr.unicode.org', description: 'time zone codes, under the Unicode licence' },
      { name: 'Timezone Boundary Builder', url: 'https://github.com/evansiroky/timezone-boundary-builder', description: 'time zone boundaries, mostly from OpenStreetMap, used through geo-tz (MIT)' },
    ],
  },
  {
    title: 'Software',
    items: [
      { name: 'React', url: 'https://react.dev', description: 'MIT' },
      { name: 'React Router', url: 'https://reactrouter.com', description: 'MIT' },
      { name: 'MUI', url: 'https://mui.com', description: 'components, icons and date pickers, MIT' },
      { name: 'Emotion', url: 'https://emotion.sh', description: 'MIT' },
      { name: 'Day.js', url: 'https://day.js.org', description: 'MIT' },
      { name: 'MapLibre GL JS', url: 'https://maplibre.org', description: 'the globe, BSD-3-Clause' },
      { name: 'three.js', url: 'https://threejs.org', description: 'the 3D plane, MIT' },
      { name: 'Leaflet', url: 'https://leafletjs.com', description: 'the airport maps, BSD-2-Clause' },
      { name: 'Leaflet.markercluster', url: 'https://github.com/Leaflet/Leaflet.markercluster', description: 'MIT' },
      { name: 'Single Page Apps for GitHub Pages', url: 'https://github.com/rafgraph/spa-github-pages', description: 'direct links to pages, MIT' },
    ],
  },
  {
    title: 'Images',
    items: [
      { name: 'Background map and plane', description: 'created with ChatGPT' },
    ],
  },
]

export default function AcknowledgementsPage() {
  return (
    <div className="table-box acknowledgements">
      <h2>Acknowledgements</h2>
      <p>This app is built with the help of these services, data and software. Thank you to everyone behind them.</p>
      <div className="acknowledgements-list">
        {SECTIONS.map(({ title, items }) => (
          <section key={title}>
            <h3>{title}</h3>
            <ul>
              {items.map(({ name, url, description }) => (
                <li key={name}>
                  {url ? <a href={url} target="_blank" rel="noreferrer">{name}</a> : name}: {description}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {/* Made by the build (see vite.config.ts), so not there in dev */}
        <p>
          <a href={`${import.meta.env.BASE_URL}third-party-licences.txt`} target="_blank" rel="noreferrer">Full licence texts</a>
        </p>
      </div>
    </div>
  )
}
