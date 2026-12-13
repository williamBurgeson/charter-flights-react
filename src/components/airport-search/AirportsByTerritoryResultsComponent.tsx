import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { readNumber } from '../../utils/query-string-utils'
import { currentPageVisitState } from '../../utils/page-visit'
import { useAirportSearch, type AirportSearchResult } from '../../hooks/useAirportSearch'
import AirportResultsTableComponent, { type AirportSort, type AirportSortField } from './AirportResultsTableComponent'
import PagingComponent from '../common/PagingComponent'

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

export default function AirportsByTerritoryResultsComponent() {
  const { searchAirports } = useAirportSearch()
  // The page always follows the url, so Back and Forward step through pages
  const [searchParams, setSearchParams] = useSearchParams()
  const pageIndex = readPageIndexFromQueryString(searchParams)
  const sort = readSortFromQueryString(searchParams)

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

  // No filter yet, so this searches all airports, a page at a time
  // (the effect depends on the sort's field and direction, not the sort object,
  // which is new on every render)
  const { field: sortField, direction: sortDirection } = sort
  useEffect(() => {
    const load = async () => {
      const r = await searchAirports({ pageIndex, pageSize, sortByAirportFields: { [sortField]: sortDirection } })
      setResults(r)
    }
    load()
  }, [searchAirports, pageIndex, sortField, sortDirection])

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
