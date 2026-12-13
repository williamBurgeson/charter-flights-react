import './AirportResultsTableComponent.css'
import type { Airport } from '../../models/airport.model'

// One row of the table; distance only when the search worked one out
export type AirportResultRow = {
  airport: Airport
  distance?: number
}

type Props = {
  rows: AirportResultRow[]
  // If given, a distance column is shown, headed with these units
  distanceUnits?: string
}

// Shared table of airports, used by the From Point and By Territories tabs.
// Only displays the rows it is given; searching and paging are up to the host.
export default function AirportResultsTableComponent({ rows, distanceUnits }: Props) {
  const showDistance = distanceUnits !== undefined

  return (
    <table className={`airport-results-table ${showDistance ? 'with-distance' : ''}`}>
      <thead>
        <tr>
          <th>Code</th>
          <th className="col-name">Name</th>
          <th className="col-country">Country</th>
          <th className="col-name-country">Name</th>
          {showDistance && <th>Distance ({distanceUnits})</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.airport.code}>
            <td>{r.airport.code}</td>
            <td className="col-name">{r.airport.name}</td>
            <td className="col-country">{r.airport.country}</td>
            <td className="col-name-country">{r.airport.name} ({r.airport.country})</td>
            {showDistance && <td>{Number(r.distance).toFixed(1)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
