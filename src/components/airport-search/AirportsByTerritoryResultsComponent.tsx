import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { readNumber } from '../../utils/query-string-utils'
import { currentPageVisitState } from '../../utils/page-visit'
import { useAirportSearch, type AirportSearchResult } from '../../hooks/useAirportSearch'
import AirportResultsTableComponent, { type AirportSort, type AirportSortField } from './AirportResultsTableComponent'
import PagingComponent from '../common/PagingComponent'
import type { ContinentCode } from '../../models/continent.model'

const pageSize = 10

// The page in the url is 1-based (?page=1 is the first page), as for flights;
// missing or invalid means the first page
function readPageIndexFromQueryString(searchParams: URLSearchParams): number {
  const page = readNumber(searchParams, 'page')
  if (page === null || page < 1) {
    return 0
  }
  return Math.floor(page) - 1
}

const sortFields: AirportSortField[] = ['code', 'name', 'country']
const defaultSort: AirportSort = { field: 'name', direction: 'asc' }

// The sort in the url (?sort=name&dir=desc); anything missing or unknown falls
// back to the default (name, ascending)
function readSortFromQueryString(searchParams: URLSearchParams): AirportSort {
  const field = sortFields.find((f) => f === searchParams.get('sort')) ?? defaultSort.field
  const direction = searchParams.get('dir') === 'desc' ? 'desc' : 'asc'
  return { field, direction }
}

// A comma-separated list of codes from the url (e.g. ?countries=FR,UK) as a
// list; empty if blank. Unknown codes simply match nothing.
function splitCodes(value: string): string[] {
  return value.split(',').map((c) => c.trim()).filter((c) => c !== '')
}

export default function AirportsByTerritoryResultsComponent() {
  const { searchAirports } = useAirportSearch()
  // The page always follows the url, so Back and Forward step through pages
  const [searchParams, setSearchParams] = useSearchParams()
  const pageIndex = readPageIndexFromQueryString(searchParams)
  const sort = readSortFromQueryString(searchParams)

  // The filter written by the Filter tab's Search button
  const nameOrCode = searchParams.get('q') ?? ''
  const continentsParam = searchParams.get('continents') ?? ''
  const countriesParam = searchParams.get('countries') ?? ''

  // Each page is a new history entry; other values in the url are kept
  const goToPage = (newPageIndex: number) => {
    const next = new URLSearchParams(searchParams)
    next.set('page', String(newPageIndex + 1))
    setSearchParams(next, { state: currentPageVisitState() })
  }

  // A new sort is a new history entry too, and goes back to the first page
  const changeSort = (newSort: AirportSort) => {
    const next = new URLSearchParams(searchParams)
    next.set('sort', newSort.field)
    next.set('dir', newSort.direction)
    next.delete('page')
    setSearchParams(next, { state: currentPageVisitState() })
  }

  const [results, setResults] = useState<AirportSearchResult | null>(null)

  // Search a page at a time with the filter, if any (none means all airports).
  // The effect depends on plain values (strings, numbers), not on objects or
  // lists, which are new on every render and would make it run every time.
  const { field: sortField, direction: sortDirection } = sort
  useEffect(() => {
    const load = async () => {
      const r = await searchAirports({
        nameOrCodeContains: nameOrCode,
        continentCodes: splitCodes(continentsParam) as ContinentCode[],
        countryCodes: splitCodes(countriesParam),
        pageIndex,
        pageSize,
        sortByAirportFields: { [sortField]: sortDirection },
      })
      setResults(r)
    }
    load()
  }, [searchAirports, pageIndex, sortField, sortDirection, nameOrCode, continentsParam, countriesParam])

  if (results === null) {
    return <div className="airports-by-territory-results">Loading airports...</div>
  }

  if (results.airports.length === 0) {
    return <div className="airports-by-territory-results">No airports found.</div>
  }

  return (
    <div className="airports-by-territory-results">
      <AirportResultsTableComponent rows={results.airports.map((airport) => ({ airport }))}
        sortable sort={sort} onSortChange={changeSort} />
      <PagingComponent pageIndex={results.pageIndex} pageSize={results.pageSize} totalCount={results.totalCount} onPageChange={goToPage} />
    </div>
  )
}
