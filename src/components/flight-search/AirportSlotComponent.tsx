import './AirportSlotComponent.css'
import AirportsByTerritoryFilterComponent, { type TerritoryFilter } from '../airport-search/AirportsByTerritoryFilterComponent'
import AirportPickerComponent from '../airport-search/AirportPickerComponent'
import type { Airport } from '../../models/airport.model'
import { isAirportIn } from '../../utils/airport-codes'

// What a slot (From, To or Either) is set to. All three add together (a
// union): airports in these continents, in these countries, or picked by hand.
// The fields have the same names as in AirportSearchParams.
export type AirportSlot = {
  continentCodes: string[]
  countryCodes: string[]
  // Codes (IATA) of airports picked on the map or from a point
  airportCodes: string[]
}

type Props = {
  // What to show as chosen; the host owns it
  value: AirportSlot
  // Each click, with the whole slot as it would be after it
  onChange: (value: AirportSlot) => void
}

// One airport criterion of the flight search: continents and countries from
// the territory filter (without its name or code text, which would narrow the
// union rather than add to it), plus airports picked on the map or from a
// point. Only displays and reports changes; the host decides when to search.
export default function AirportSlotComponent({ value, onChange }: Props) {
  // The territory filter's part of the slot. Its text is always blank here
  const territoryFilter: TerritoryFilter = {
    nameOrCode: '',
    continentCodes: value.continentCodes,
    countryCodes: value.countryCodes,
  }

  const handleTerritoryFilterChange = (filter: TerritoryFilter) => {
    onChange({ ...value, continentCodes: filter.continentCodes, countryCodes: filter.countryCodes })
  }

  // Clicking an airport adds it, or takes it out if already picked
  const handleAirportClick = (airport: Airport) => {
    const airportCodes = isAirportIn(value.airportCodes, airport)
      ? value.airportCodes.filter((c) => c !== airport.iata && c !== airport.code)
      : [...value.airportCodes, airport.iata]
    onChange({ ...value, airportCodes })
  }

  const handleRemove = (code: string) => {
    onChange({ ...value, airportCodes: value.airportCodes.filter((c) => c !== code) })
  }

  const handleClear = () => {
    onChange({ ...value, airportCodes: [] })
  }

  // The picker comes first: its buttons and chips are short and stay put,
  // while the filter's open list takes the space left below and scrolls
  return (
    <div className="airport-slot">
      <AirportPickerComponent
        selectedAirportCodes={value.airportCodes}
        onAirportClick={handleAirportClick}
        onRemove={handleRemove}
        onClear={handleClear}
      />
      <AirportsByTerritoryFilterComponent
        value={territoryFilter}
        onChange={handleTerritoryFilterChange}
        showNameOrCode={false}
      />
    </div>
  )
}
