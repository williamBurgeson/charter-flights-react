import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import useFlightQueryParams from '../../hooks/useFlightQueryParams'
import type { FlightQuery } from '../../hooks/useFlightQueryParams'
import type { FlightSearchResult, FlightSearchParams } from '../../hooks/useFlightSearch'
import { currentPageVisitState } from '../../utils/page-visit'
import { toQueryString } from '../../utils/query-string-utils'
import { readPlainDate } from '../../utils/departure-dates-query-string'

type Props = {
  searchResults?: FlightSearchResult | null
  searchParams?: FlightSearchParams | null
}

// The fixed time for asOf on the next page: the time this page's list started
// from, so 'now' doesn't move on between pages and shift the list. None when
// the user chose a departFrom date, which is fixed already, or past flights
// are included, so the list starts with the earliest flight anyway.
function getCanonicalAsOf(q?: FlightQuery | null, searchParams?: FlightSearchParams | null): string | undefined {
  const userChoseDepartFrom = readPlainDate(q?.departFrom) !== null
  if (userChoseDepartFrom || q?.includePast) {
    return undefined
  }
  if (searchParams?.departureDateFrom) {
    return searchParams.departureDateFrom.toISOString()
  }
  return new Date().toISOString()
}

export default function FlightResultsFooterComponent({ searchResults, searchParams }: Props) {
  const { getQuery } = useFlightQueryParams()
  const navigate = useNavigate()

  const pageIndex = searchResults?.pageIndex ?? 0
  const pageSize = searchResults?.pageSize ?? (searchResults?.flights?.length ?? 0)
  const total = searchResults?.totalCount ?? (searchResults?.flights?.length ?? 0)
  const currentPage = pageIndex + 1
  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1

  const goToPage = useCallback(
    (targetPage: number) => {
      const q = getQuery()

      const sp = new URLSearchParams()
      const explicit = q?.explicitlySuppliedValues ?? {}
      for (const [k, v] of Object.entries(explicit)) sp.set(k, v)
      // Always the fixed time, even if the url already has asOf: it may be
      // 'now', which would otherwise be carried to the next page and give a
      // later starting time there, shifting the list between pages
      const canonicalAsOf = getCanonicalAsOf(q, searchParams)
      if (canonicalAsOf) sp.set('asOf', canonicalAsOf)
      // A departFrom that isn't a plain date ('now', or a full time) is from
      // older links; asOf has taken over its job
      if (q?.departFrom !== undefined && readPlainDate(q.departFrom) === null) sp.delete('departFrom')
      sp.set('page', String(targetPage))
      sp.set('tab', 'results')
      navigate({ pathname: '/flight-search', search: toQueryString(sp) }, { state: currentPageVisitState() })
    },
    [getQuery, navigate, searchParams]
  )

  const prevDisabled = currentPage <= 1
  const nextDisabled = currentPage >= totalPages

  const start = pageIndex * pageSize + (pageSize > 0 ? 1 : 0)
  const end = start + (searchResults?.flights?.length ?? 0) - 1

  return (
    <div className="pagination">
      <span
        role="button"
        aria-disabled={prevDisabled}
        className={`arrow ${prevDisabled ? 'disabled' : ''}`}
        onClick={() => !prevDisabled && goToPage(currentPage - 1)}
      >
        &laquo;
      </span>
      {`Displaying ${start}–${end} of ${total}`}
      <span
        role="button"
        aria-disabled={nextDisabled}
        className={`arrow ${nextDisabled ? 'disabled' : ''}`}
        onClick={() => !nextDisabled && goToPage(currentPage + 1)}
      >
        &raquo;
      </span>
    </div>
  )
}