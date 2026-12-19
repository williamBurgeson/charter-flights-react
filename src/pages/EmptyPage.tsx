import { useState, useCallback, useEffect } from 'react'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import AirportsMapComponent, { type AirportSelectPayload } from '../components/airport-search/AirportsMapComponent'
import AirportResultsTableComponent from '../components/airport-search/AirportResultsTableComponent'
import PagingComponent from '../components/common/PagingComponent'
import NearestAirportsComponent from '../components/airport-search/NearestAirportsComponent'
import SelectedAirportsComponent from '../components/airport-search/SelectedAirportsComponent'
import { useAirportSearch, type AirportSearchResult } from '../hooks/useAirportSearch'
import type { Airport } from '../models/airport.model'

// Airports per page in the table
const pageSize = 10

// For now a test bed for picking several airports, ahead of the flight search
// criteria: on the map or from a point (each in its own popup), or in the UK
// table. All three share the same pot.
export function EmptyPage() {
  // The pot: codes of the airports picked, in the order picked
  const [selectedAirportCodes, setSelectedAirportCodes] = useState<string[]>([])

  // Adds the airport to the pot, or takes it out if already there.
  // useCallback with no dependencies keeps the same function on every render,
  // which matters for the map: a new one would make the map host rebuild it.
  const toggleAirport = useCallback((airport: Airport) => {
    const code = airport.code
    setSelectedAirportCodes(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    )
  }, [])

  const removeAirport = useCallback((code: string) => {
    setSelectedAirportCodes(prev => prev.filter(c => c !== code))
  }, [])

  const handleSelectedAirport = useCallback((p: AirportSelectPayload) => {
    if (!p.airport) {
      return
    }
    toggleAirport(p.airport)
  }, [toggleAirport])

  // Which popup is open, if any. On phones the popups fill the screen
  const [mapDialogOpen, setMapDialogOpen] = useState(false)
  const [pointDialogOpen, setPointDialogOpen] = useState(false)
  const theme = useTheme()
  const fullScreenDialogs = useMediaQuery(theme.breakpoints.down('sm'))

  // The chips, used on the page and in each popup so the pot shows as you pick
  const selectedAirports = (
    <SelectedAirportsComponent
      airportCodes={selectedAirportCodes}
      onRemove={removeAirport}
      onClear={() => setSelectedAirportCodes([])}
    />
  )

  // The table: UK airports by name, a page at a time (the page is kept here
  // rather than in the url, as this is only a test bed)
  const { searchAirports } = useAirportSearch()
  const [pageIndex, setPageIndex] = useState(0)
  const [results, setResults] = useState<AirportSearchResult | null>(null)

  useEffect(() => {
    const load = async () => {
      const r = await searchAirports({
        countryCodes: ['UK'],
        pageIndex,
        pageSize,
        sortByAirportFields: { name: 'asc' },
      })
      setResults(r)
    }
    load()
  }, [searchAirports, pageIndex])

  return (
    <div className="table-box">
      <h2>Airport picker (trial)</h2>
      <Stack direction="row" spacing={1} justifyContent="center">
        <Button variant="outlined" onClick={() => setMapDialogOpen(true)}>Add from map</Button>
        <Button variant="outlined" onClick={() => setPointDialogOpen(true)}>Add from a point</Button>
      </Stack>
      {selectedAirports}

      <Dialog open={mapDialogOpen} onClose={() => setMapDialogOpen(false)}
        fullWidth maxWidth="md" fullScreen={fullScreenDialogs}>
        <DialogTitle>Pick airports on the map</DialogTitle>
        <DialogContent>
          <AirportsMapComponent
            selectedAirportCodes={selectedAirportCodes}
            showAirportPopups={false}
            onSelectedAirport={handleSelectedAirport}
          />
          {selectedAirports}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMapDialogOpen(false)}>Done</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={pointDialogOpen} onClose={() => setPointDialogOpen(false)}
        fullWidth maxWidth="md" fullScreen={fullScreenDialogs}>
        <DialogTitle>Pick airports near a point</DialogTitle>
        <DialogContent>
          <NearestAirportsComponent
            selectedAirportCodes={selectedAirportCodes}
            onAirportClick={toggleAirport}
          />
          {selectedAirports}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPointDialogOpen(false)}>Done</Button>
        </DialogActions>
      </Dialog>

      <h3>UK airports</h3>
      {results === null
        ? <p>Loading airports...</p>
        : <>
            <AirportResultsTableComponent
              rows={results.airports.map((airport) => ({ airport }))}
              selectedAirportCodes={selectedAirportCodes}
              onAirportClick={toggleAirport}
            />
            <PagingComponent
              pageIndex={results.pageIndex}
              pageSize={results.pageSize}
              totalCount={results.totalCount}
              onPageChange={setPageIndex}
            />
          </>
      }
    </div>
  )
}
