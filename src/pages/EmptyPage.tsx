import { useState, useCallback } from 'react'
import Button from '@mui/material/Button'
import AirportsMapComponent, { type AirportSelectPayload } from '../components/airport-search/AirportsMapComponent'

// For now a test bed for picking several airports on the map, ahead of the
// flight search criteria
export function EmptyPage() {
  // The pot: codes of the airports picked on the map, in the order picked
  const [selectedAirportCodes, setSelectedAirportCodes] = useState<string[]>([])

  // A click adds the airport to the pot, or takes it out if already there.
  // useCallback with no dependencies keeps the same function on every render,
  // which matters here: a new one would make the map host rebuild the map.
  const handleSelectedAirport = useCallback((p: AirportSelectPayload) => {
    if (!p.airport) {
      return
    }

    const code = p.airport.code
    setSelectedAirportCodes(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    )
  }, [])

  return (
    <div className="table-box">
      <h2>Airport picker (trial)</h2>
      <AirportsMapComponent
        selectedAirportCodes={selectedAirportCodes}
        showAirportPopups={false}
        onSelectedAirport={handleSelectedAirport}
      />
      <p>Selected: {selectedAirportCodes.length ? selectedAirportCodes.join(', ') : 'none'}</p>
      <Button
        variant="outlined"
        size="small"
        disabled={!selectedAirportCodes.length}
        onClick={() => setSelectedAirportCodes([])}
      >
        Clear airports
      </Button>
    </div>
  )
}
