import { useState, useCallback, useEffect, useRef } from 'react'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import AirportsMapComponent, { type AirportSelectPayload } from './AirportsMapComponent'
import NearestAirportsComponent from './NearestAirportsComponent'
import SelectedAirportsComponent from './SelectedAirportsComponent'
import type { Airport } from '../../models/airport.model'

type Props = {
  // IATA codes of the airports picked, shown as chips and highlighted in the popups
  selectedAirportCodes: string[]
  // An airport was clicked on the map or in the From Point list. The host
  // decides what that means (usually: add it, or take it out if already picked)
  onAirportClick: (airport: Airport) => void
  // A chip's delete icon was clicked
  onRemove: (code: string) => void
  // The Clear button was clicked
  onClear: () => void
  // For a host that keeps just one airport (default false): a popup closes as
  // soon as an airport is clicked, and the buttons say Choose and Clear
  // rather than Add and Clear airports
  single?: boolean
}

// Picking several airports: buttons opening the map and From Point popups,
// and the picked airports as chips (also shown inside each popup, so the pot
// shows as you pick). Only displays and reports clicks; the host owns the pot.
export default function AirportPickerComponent({ selectedAirportCodes, onAirportClick, onRemove, onClear, single = false }: Props) {
  // Which popup is open, if any. On phones the popups fill the screen
  const [mapDialogOpen, setMapDialogOpen] = useState(false)
  const [pointDialogOpen, setPointDialogOpen] = useState(false)
  const theme = useTheme()
  const fullScreenDialogs = useMediaQuery(theme.breakpoints.down('sm'))

  // The latest onAirportClick, held in a ref so handleSelectedAirport keeps the
  // same function on every render: a new one would make the map host rebuild
  // the map. The host then needn't wrap its handler in useCallback
  const onAirportClickRef = useRef(onAirportClick)
  const singleRef = useRef(single)
  useEffect(() => {
    onAirportClickRef.current = onAirportClick
    singleRef.current = single
  }, [onAirportClick, single])

  // Report the click; when picking just one airport, that's the end of the
  // popup's job, so close it
  const handleAirportClick = useCallback((airport: Airport) => {
    onAirportClickRef.current(airport)
    if (singleRef.current) {
      setMapDialogOpen(false)
      setPointDialogOpen(false)
    }
  }, [])

  const handleSelectedAirport = useCallback((p: AirportSelectPayload) => {
    if (!p.airport) {
      return
    }
    handleAirportClick(p.airport)
  }, [handleAirportClick])

  const selectedAirports = (
    <SelectedAirportsComponent
      airportCodes={selectedAirportCodes}
      onRemove={onRemove}
      onClear={onClear}
      clearLabel={single ? 'Clear' : undefined}
    />
  )

  return (
    <>
      <Stack direction="row" spacing={1} justifyContent="center">
        <Button variant="outlined" onClick={() => setMapDialogOpen(true)}>{single ? 'Choose on map' : 'Add from map'}</Button>
        <Button variant="outlined" onClick={() => setPointDialogOpen(true)}>{single ? 'Choose from a point' : 'Add from a point'}</Button>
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
            onAirportClick={handleAirportClick}
          />
          {selectedAirports}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPointDialogOpen(false)}>Done</Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
