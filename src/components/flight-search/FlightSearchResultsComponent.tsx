import { useEffect, useCallback, useState } from 'react'
import useFlightQueryParams from '../../hooks/useFlightQueryParams'
import { useFlightSearch, type FlightSearchParams, type FlightSearchResult } from '../../hooks/useFlightSearch'
import type { FlightQuery } from '../../hooks/useFlightQueryParams'
import './FlightSearchResultsComponent.css'
import FlightItemDisplayComponent from './FlightItemDisplayComponent'
import FlightResultsFooterComponent from './FlightResultsFooterComponent'
import { airportSlotToSearchParams } from '../../utils/airport-slot-query-string'
import { departureDatesToRange, readPlainDate } from '../../utils/departure-dates-query-string'

type Props = {
  // Rows per page when the url doesn't give a pageSize (the home page uses 8)
  defaultPageSize?: number
}

// The flight list, used by both the Flight Search page and the home page.
// Reads the page, page size and departure time from the url, with defaults
// for anything missing, so it also works on a page with no query string.
export default function FlightSearchResultsComponent({ defaultPageSize = 6 }: Props) {
  const { getQuery } = useFlightQueryParams()

  const { searchFlights } = useFlightSearch()
  
  const [flightsToDisplay, setFlightsToDisplay] = useState<FlightSearchResult | null>(null)
  const [activeSearchParams, setActiveSearchParams] = useState<FlightSearchParams | null>(null)

  const applyQueryParams = useCallback((snapshot: FlightQuery): FlightSearchParams => {
    if (snapshot.pageSize === undefined) {
      snapshot.pageSize = defaultPageSize
    }
    if (snapshot.page === undefined) {
      snapshot.page = 1
    }
    const params: FlightSearchParams = {}
    params.pageIndex = snapshot.page - 1
    params.pageSize = snapshot.pageSize
    // Flights from the start of the chosen from date if there is one;
    // otherwise from the earliest flight if past flights are included, or
    // else from asOf: a fixed time when paging, or now. Up to the end of the
    // chosen to date, if any
    const chosenDates = departureDatesToRange({
      from: readPlainDate(snapshot.departFrom),
      to: readPlainDate(snapshot.departTo),
      includePast: snapshot.includePast,
    })
    const asOf = snapshot.asOf === undefined || snapshot.asOf === 'now' ? new Date() : new Date(snapshot.asOf)
    params.departureDateFrom = chosenDates.from ?? (snapshot.includePast ? undefined : asOf)
    params.departureDateTo = chosenDates.to
    // The criteria's airport slots; an empty one means any airport
    params.airportFromSearchParams = airportSlotToSearchParams(snapshot.from)
    params.airportToSearchParams = airportSlotToSearchParams(snapshot.to)
    params.airportEitherSearchParams = airportSlotToSearchParams(snapshot.either)

    return params
  }, [defaultPageSize])

  // Page_Load: run initialization side-effects once on mount
  const Page_Load = useCallback(() => {
    const doPage_Load = async() => {
      const snapshot = getQuery()
      const fsParams = applyQueryParams(snapshot as FlightQuery)
      setActiveSearchParams(fsParams)
      const results = await searchFlights(fsParams)
      setFlightsToDisplay(() => results)
    }
    doPage_Load()
  }, [getQuery, applyQueryParams, searchFlights])

  useEffect(() => {
    Page_Load()
  }, [Page_Load])

  if (flightsToDisplay === null) {
    return <div className="flight-search-results">Loading flight search results...</div>
  }

  if (flightsToDisplay.flights.length === 0) {
    return <div className="flight-search-results">No flights found matching the search criteria.</div>
  }

  return (
    <div className={`flight-search-results`}>
      {flightsToDisplay.flights.map((flight, index) => {
        return (
          <FlightItemDisplayComponent key={index} flight={flight} />
        )
      })}
      <FlightResultsFooterComponent searchResults={flightsToDisplay} searchParams={activeSearchParams} />
    </div>
  )
}
