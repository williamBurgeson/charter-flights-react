import { useState } from 'react'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Button from '@mui/material/Button'
import '../common/tabs.css'
import './FlightSearchCriteriaComponent.css'
import AirportSlotComponent, { type AirportSlot } from './AirportSlotComponent'

const emptySlot: AirportSlot = { continentCodes: [], countryCodes: [], airportCodes: [] }

// A tab label with how many things the slot has chosen, e.g. "From (3)"
function slotLabel(name: string, slot: AirportSlot): string {
  const count = slot.continentCodes.length + slot.countryCodes.length + slot.airportCodes.length
  return count > 0 ? `${name} (${count})` : name
}

// The flight search criteria: a From, To and Either slot, one tab each, with
// one Search button for them all. Holds the three slots as a draft.
export default function FlightSearchCriteriaComponent() {
  const [selectedTabIndex, setSelectedTabIndex] = useState(0)

  // The draft: what each slot is set to
  const [from, setFrom] = useState<AirportSlot>(emptySlot)
  const [to, setTo] = useState<AirportSlot>(emptySlot)
  const [either, setEither] = useState<AirportSlot>(emptySlot)

  return (
    <div className="flight-search-criteria">
      <div className="flight-search-criteria-actions">
        {/* not connected yet: Search will write the criteria to the url */}
        <Button variant="contained" size="small" disabled>Search</Button>
      </div>

      <div className="tab-set">
        <Tabs value={selectedTabIndex} onChange={(_, v) => setSelectedTabIndex(v)} aria-label="flight search criteria tabs">
          <Tab label={slotLabel('From', from)} className="tab-header tab-header-left" />
          <Tab label={slotLabel('To', to)} className="tab-header tab-header-inner" />
          <Tab label={slotLabel('Either', either)} className="tab-header tab-header-right" />
        </Tabs>
      </div>

      {/* Only the open tab's slot is shown; the slots' values are kept here,
          so nothing chosen is lost when switching tabs */}
      <div className="flight-search-criteria-slot">
        {selectedTabIndex === 0 && <AirportSlotComponent value={from} onChange={setFrom} />}
        {selectedTabIndex === 1 && <AirportSlotComponent value={to} onChange={setTo} />}
        {selectedTabIndex === 2 && <AirportSlotComponent value={either} onChange={setEither} />}
      </div>
    </div>
  )
}
