import { useState, useCallback, useEffect } from 'react'
import AirportsMapComponent, { type AirportSelectPayload } from '../components/airport-search/AirportsMapComponent'
import AirportResultsTableComponent from '../components/airport-search/AirportResultsTableComponent'
import PagingComponent from '../components/common/PagingComponent'
import NearestAirportsComponent from '../components/airport-search/NearestAirportsComponent'
import SelectedAirportsComponent from '../components/airport-search/SelectedAirportsComponent'
import { useAirportSearch, type AirportSearchResult } from '../hooks/useAirportSearch'
import type { Airport } from '../models/airport.model'

// Airports per page in the table
const pageSize = 10

// For now a test bed for picking several airports, on the map, in the UK
// table or from a point, ahead of the flight search criteria. All three share
// the same pot.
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
      <AirportsMapComponent
        selectedAirportCodes={selectedAirportCodes}
        showAirportPopups={false}
        onSelectedAirport={handleSelectedAirport}
      />
      <SelectedAirportsComponent
        airportCodes={selectedAirportCodes}
        onRemove={removeAirport}
        onClear={() => setSelectedAirportCodes([])}
      />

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

      <h3>From a point</h3>
      <NearestAirportsComponent
        selectedAirportCodes={selectedAirportCodes}
        onAirportClick={toggleAirport}
      />
    </div>
  )
}
