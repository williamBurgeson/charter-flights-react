import './SelectedAirportsComponent.css'
import { useEffect, useState } from 'react'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import { useAirports } from '../../hooks/data/useAirports'

type Props = {
  // IATA codes of the airports picked, shown as chips in this order
  airportCodes: string[]
  // A chip's delete icon was clicked (or Backspace/Delete on a focused chip)
  onRemove: (code: string) => void
  // The Clear button was clicked
  onClear: () => void
  // The Clear button's text (default 'Clear airports')
  clearLabel?: string
}

// The pot of picked airports, as removable chips with a Clear button. Only
// displays the codes it is given and reports removals; the host owns the pot.
export default function SelectedAirportsComponent({ airportCodes, onRemove, onClear, clearLabel = 'Clear airports' }: Props) {
  const { getByCodeValues } = useAirports()

  // Old links can have ICAO codes instead; the chips show the IATA code for those too
  const [iataForCode, setIataForCode] = useState<Map<string, string>>(new Map())

  useEffect(() => {
    let cancelled = false
    getByCodeValues(airportCodes).then((airports) => {
      if (cancelled) {
        return
      }
      setIataForCode(new Map(airports.map((a) => [a.code, a.iata])))
    })
    return () => { cancelled = true }
  }, [airportCodes, getByCodeValues])

  return (
    <div className="selected-airports">
      {airportCodes.length === 0
        ? <span className="selected-airports-none">No airports selected</span>
        : airportCodes.map((code) => (
            <Chip
              key={code}
              label={iataForCode.get(code) ?? code}
              size="small"
              color="primary"
              variant="outlined"
              onDelete={() => onRemove(code)}
            />
          ))
      }
      <Button size="small" disabled={airportCodes.length === 0} onClick={onClear}>
        {clearLabel}
      </Button>
    </div>
  )
}
