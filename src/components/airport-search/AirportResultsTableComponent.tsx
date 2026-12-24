import './AirportResultsTableComponent.css'
import type { Airport } from '../../models/airport.model'
import { isAirportIn } from '../../utils/airport-codes'

// One row of the table; distance only when the search worked one out
export type AirportResultRow = {
  airport: Airport
  distance?: number
}

// The columns that can be sorted on, and how
export type AirportSortField = 'iata' | 'name' | 'country'
export type AirportSort = { field: AirportSortField; direction: 'asc' | 'desc' }

type Props = {
  rows: AirportResultRow[]
  // If given, a distance column is shown, headed with these units
  distanceUnits?: string
  // If true, the Code, Name and Country headers can be clicked to sort. The
  // table only shows the current sort and reports clicks; the host does the
  // sorting (e.g. through the search) and passes the new sort back in.
  sortable?: boolean
  sort?: AirportSort
  onSortChange?: (sort: AirportSort) => void
  // If given, rows can be clicked (or Enter/Space), and the table reports the
  // airport; what a click means (such as selecting it) is up to the host
  onAirportClick?: (airport: Airport) => void
  // IATA codes of the airports to show as selected; leave out for none
  selectedAirportCodes?: string[]
}

// Shared table of airports, used by the From Point and By Territories tabs.
// Only displays the rows it is given; searching and paging are up to the host.
export default function AirportResultsTableComponent({ rows, distanceUnits, sortable = false, sort, onSortChange, onAirportClick, selectedAirportCodes }: Props) {
  const showDistance = distanceUnits !== undefined
  const selectedCodes = selectedAirportCodes ?? []
  const rowsAreClickable = onAirportClick !== undefined

  // Enter or Space on a focused row acts like a click
  const handleRowKeyDown = (e: React.KeyboardEvent, airport: Airport) => {
    if (e.key !== 'Enter' && e.key !== ' ') {
      return
    }
    e.preventDefault()
    onAirportClick?.(airport)
  }

  // Clicking the sorted column flips its direction; another column starts ascending
  const handleHeaderClick = (field: AirportSortField) => {
    if (!sortable || !onSortChange) {
      return
    }
    const direction = sort?.field === field && sort.direction === 'asc' ? 'desc' : 'asc'
    onSortChange({ field, direction })
  }

  // A header cell, clickable and showing an arrow when the table is sortable
  const header = (label: string, field: AirportSortField, className?: string) => {
    if (!sortable) {
      return <th className={className}>{label}</th>
    }
    const isSorted = sort?.field === field
    // Every sortable header has an arrow, hidden unless it is the sorted column,
    // so the headers keep the same width whichever column is sorted
    const arrow = isSorted && sort.direction === 'desc' ? '▼' : '▲'
    const ariaSort = isSorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'
    return (
      <th className={`${className ?? ''} sortable`} aria-sort={ariaSort} onClick={() => handleHeaderClick(field)}>
        {label}<span className={`sort-arrow ${isSorted ? '' : 'sort-arrow-hidden'}`}>{arrow}</span>
      </th>
    )
  }

  return (
    <table className={`airport-results-table ${showDistance ? 'with-distance' : ''}`}>
      <thead>
        <tr>
          {header('Code', 'iata', 'col-code')}
          {header('Name', 'name', 'col-name')}
          {header('Country', 'country', 'col-country')}
          {/* the combined column sorts by name */}
          {header('Name', 'name', 'col-name-country')}
          {showDistance && <th className="col-distance">Distance ({distanceUnits})</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr
            key={r.airport.code}
            className={`${rowsAreClickable ? 'clickable' : ''} ${isAirportIn(selectedCodes, r.airport) ? 'selected' : ''}`}
            onClick={rowsAreClickable ? () => onAirportClick(r.airport) : undefined}
            onKeyDown={rowsAreClickable ? (e) => handleRowKeyDown(e, r.airport) : undefined}
            tabIndex={rowsAreClickable ? 0 : undefined}
          >
            <td>{r.airport.iata}</td>
            <td className="col-name">{r.airport.name}</td>
            <td className="col-country">{r.airport.country}</td>
            <td className="col-name-country">{r.airport.name} ({r.airport.country})</td>
            {showDistance && <td className="col-distance">{Number(r.distance).toFixed(1)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
