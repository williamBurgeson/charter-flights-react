import './SelectedAirportsComponent.css'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'

type Props = {
  // Codes of the airports picked, shown as chips in this order
  airportCodes: string[]
  // A chip's delete icon was clicked (or Backspace/Delete on a focused chip)
  onRemove: (code: string) => void
  // The Clear button was clicked
  onClear: () => void
}

// The pot of picked airports, as removable chips with a Clear button. Only
// displays the codes it is given and reports removals; the host owns the pot.
export default function SelectedAirportsComponent({ airportCodes, onRemove, onClear }: Props) {
  return (
    <div className="selected-airports">
      {airportCodes.length === 0
        ? <span className="selected-airports-none">No airports selected</span>
        : airportCodes.map((code) => (
            <Chip
              key={code}
              label={code}
              size="small"
              color="primary"
              variant="outlined"
              onDelete={() => onRemove(code)}
            />
          ))
      }
      <Button size="small" disabled={airportCodes.length === 0} onClick={onClear}>
        Clear airports
      </Button>
    </div>
  )
}
