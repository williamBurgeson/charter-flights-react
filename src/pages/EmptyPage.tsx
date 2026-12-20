import { useState, useCallback, useEffect } from 'react'
import AirportPickerComponent from '../components/airport-search/AirportPickerComponent'
import AirportResultsTableComponent from '../components/airport-search/AirportResultsTableComponent'
import PagingComponent from '../components/common/PagingComponent'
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

  // Adds the airport to the pot, or takes it out if already there
  const toggleAirport = useCallback((airport: Airport) => {
    const code = airport.code
    setSelectedAirportCodes(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    )
  }, [])

  const removeAirport = useCallback((code: string) => {
    setSelectedAirportCodes(prev => prev.filter(c => c !== code))
  }, [])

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
      <AirportPickerComponent
        selectedAirportCodes={selectedAirportCodes}
        onAirportClick={toggleAirport}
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
    </div>
  )
}
