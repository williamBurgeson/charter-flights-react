import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Button from '@mui/material/Button'
import '../common/tabs.css'
import './FlightSearchCriteriaComponent.css'
import AirportSlotComponent, { type AirportSlot } from './AirportSlotComponent'
import DepartureDatesComponent, { type DepartureDates } from './DepartureDatesComponent'
import { readAirportSlot, writeAirportSlot } from '../../utils/airport-slot-query-string'
import { readDepartureDates, writeDepartureDates } from '../../utils/departure-dates-query-string'
import { toQueryString } from '../../utils/query-string-utils'
import { currentPageVisitState } from '../../utils/page-visit'

// A tab label with how many things the slot has chosen, e.g. "From (3)"
function slotLabel(name: string, slot: AirportSlot): string {
  const count = slot.continentCodes.length + slot.countryCodes.length + slot.airportCodes.length
  return count > 0 ? `${name} (${count})` : name
}

// The Dates tab label, with how many settings are in use, e.g. "Dates (1)":
// each date, and past flights (which only counts without a from date)
function datesLabel(dates: DepartureDates): string {
  const count = (dates.from ? 1 : 0) + (dates.to ? 1 : 0) + (dates.includePast && !dates.from ? 1 : 0)
  return count > 0 ? `Dates (${count})` : 'Dates'
}

type Props = {
  // Called after Search has written the criteria to the url, e.g. to show Results
  onSearch?: () => void
}

// The flight search criteria: a From, To and Either slot and the departure
// dates, one tab each, with one Search button for them all. Holds them all as
// a draft.
export default function FlightSearchCriteriaComponent({ onSearch }: Props) {
  const [selectedTabIndex, setSelectedTabIndex] = useState(0)

  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  // The draft: starts from the criteria last searched (in the url) and is
  // only written back to the url by Search
  const [from, setFrom] = useState<AirportSlot>(() => readAirportSlot(searchParams, 'from'))
  const [to, setTo] = useState<AirportSlot>(() => readAirportSlot(searchParams, 'to'))
  const [either, setEither] = useState<AirportSlot>(() => readAirportSlot(searchParams, 'either'))
  const [dates, setDates] = useState<DepartureDates>(() => readDepartureDates(searchParams))

  // Write the criteria to the url, keeping the page size, and go back to the
  // first page; a new history entry, so Back returns to the previous search.
  // asOf goes too, so the new search lists flights from now rather than from
  // when the last search was run. Then let the parent show the results.
  const handleSearch = () => {
    const next = new URLSearchParams(searchParams)
    writeAirportSlot(next, 'from', from)
    writeAirportSlot(next, 'to', to)
    writeAirportSlot(next, 'either', either)
    writeDepartureDates(next, dates)
    next.delete('page')
    next.delete('asOf')
    navigate({ search: toQueryString(next) }, { state: currentPageVisitState() })
    onSearch?.()
  }

  return (
    <div className="flight-search-criteria">
      <div className="flight-search-criteria-actions">
        <Button variant="contained" size="small" onClick={handleSearch}>Search</Button>
      </div>

      <div className="tab-set">
        <Tabs value={selectedTabIndex} onChange={(_, v) => setSelectedTabIndex(v)} aria-label="flight search criteria tabs">
          <Tab label={slotLabel('From', from)} className="tab-header tab-header-left" />
          <Tab label={slotLabel('To', to)} className="tab-header tab-header-inner" />
          <Tab label={slotLabel('Either', either)} className="tab-header tab-header-inner" />
          <Tab label={datesLabel(dates)} className="tab-header tab-header-right" />
        </Tabs>
      </div>

      {/* Only the open tab's slot is shown; the slots' values are kept here,
          so nothing chosen is lost when switching tabs */}
      <div className="flight-search-criteria-slot">
        {selectedTabIndex === 0 && <AirportSlotComponent value={from} onChange={setFrom} />}
        {selectedTabIndex === 1 && <AirportSlotComponent value={to} onChange={setTo} />}
        {selectedTabIndex === 2 && <AirportSlotComponent value={either} onChange={setEither} />}
        {selectedTabIndex === 3 && <DepartureDatesComponent value={dates} onChange={setDates} />}
      </div>
    </div>
  )
}
