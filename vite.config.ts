import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import license, { type Dependency } from 'rollup-plugin-license'


// The plugin only finds files named LICENSE or LICENCE, and markercluster's isn't
function licenceText(dependency: Dependency): string {
  return dependency.name === 'leaflet.markercluster'
    ? `${dependency.text()}\n\n${readFileSync('node_modules/leaflet.markercluster/MIT-LICENCE.txt', 'utf8')}`
    : dependency.text()
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react({
        babel: {
          plugins: [['babel-plugin-react-compiler']],
        },
      }),
    ],
    base: env.VITE_BASE_URL || '/',
    build: {
      rollupOptions: {
        plugins: [
          // The licences of every package in the app, for the acknowledgements page
          license({
            thirdParty: {
              output: {
                file: 'dist/third-party-licences.txt',
                template: dependencies => dependencies.map(licenceText).join('\n\n---\n\n'),
              },
            },
          }),
        ],
      },
    },
  }
})
