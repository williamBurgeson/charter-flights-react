import Dialog from "@mui/material/Dialog"
import PositionSelectorMapComponent, { type PositionSelectPayload } from "./PositionSelectorMapComponent"
import { DialogContent, DialogTitle } from "@mui/material"
import type { GeoPoint } from "../../models/geo-types"

// Whether the dialog is open belongs to the parent alone: it passes isOpen,
// and the dialog reports onClose (clicking outside, Escape) or a selection,
// for the parent to close it. (A copy of "open" kept here got out of step with
// the parent's, so Change could not reopen the dialog once it had been closed
// by clicking outside.)
export default function PositionSelectorModalComponent({
  isOpen = false,
  selectedCenter,
  selectedZoom,
  onPositionSelected,
  onZoomChanged,
  onClose
}: {
  isOpen?: boolean,
  selectedCenter?: GeoPoint | null,
  selectedZoom?: number | null,
  onPositionSelected?: (p: PositionSelectPayload) => void,
  onZoomChanged?: (z: { zoom: number }) => void,
  onClose?: () => void
}) {
  const handleMapSelect = (p: PositionSelectPayload) => {
    if (typeof onPositionSelected === 'function') {
      onPositionSelected(p)
    }
  }

  return (
    <div className="position-selector-modal-component">
      <Dialog open={isOpen} onClose={() => onClose?.()} aria-labelledby="demo-dialog-title">
        <DialogTitle id="demo-dialog-title">Please select a position on the map</DialogTitle>
        <DialogContent>
          <PositionSelectorMapComponent 
            selectedCenter={selectedCenter} 
            onPositionSelected={handleMapSelect}
            selectedZoom={selectedZoom}
            onZoomChanged={onZoomChanged} />
        </DialogContent>
      </Dialog>
    </div>
  )
}