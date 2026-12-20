import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import '../common/tabs.css'
import './AirportsByTerritoryComponent.css'
import { currentPageVisitState } from '../../utils/page-visit'
import { splitCodes, toQueryString } from '../../utils/query-string-utils'
import AirportsByTerritoryFilterComponent, { type TerritoryFilter } from './AirportsByTerritoryFilterComponent'
import AirportsByTerritoryResultsComponent from './AirportsByTerritoryResultsComponent'

// The filter last searched, from the url (?q=&continents=EU,AF&countries=FR,UK)
function readFilterFromQueryString(searchParams: URLSearchParams): TerritoryFilter {
  return {
    nameOrCode: searchParams.get('q') ?? '',
    continentCodes: splitCodes(searchParams.get('continents') ?? ''),
    countryCodes: splitCodes(searchParams.get('countries') ?? ''),
  }
}

// Set a value in the url, or remove it if blank
function setOrDelete(searchParams: URLSearchParams, name: string, value: string) {
  if (value) {
    searchParams.set(name, value)
  } else {
    searchParams.delete(name)
  }
}

export default function AirportsByTerritoryComponent() {
  // default to the right-hand tab (Results) by using index 1
  const [selectedTabIndex, setSelectedTabIndex] = useState(1)

  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  // The draft filter: starts from the filter last searched (in the url) and is
  // only written back to the url by Search. Kept here, so a draft survives
  // switching between the tabs.
  const [filter, setFilter] = useState(() => readFilterFromQueryString(searchParams))

  // Write the filter to the url, keeping the sort, and go back to the first
  // page; a new history entry, so Back returns to the previous search. Then
  // show the results, which read the filter from the url.
  const handleSearch = () => {
    const next = new URLSearchParams(searchParams)
    setOrDelete(next, 'q', filter.nameOrCode.trim())
    setOrDelete(next, 'continents', [...filter.continentCodes].sort().join(','))
    setOrDelete(next, 'countries', [...filter.countryCodes].sort().join(','))
    next.delete('page')
    navigate({ search: toQueryString(next) }, { state: currentPageVisitState() })
    setSelectedTabIndex(1)
  }

  return (
    <div className="airports-by-territory">
      <div className="tab-set">
        <Tabs value={selectedTabIndex} onChange={(_, v) => setSelectedTabIndex(v)} aria-label="airports by territory tabs">
          <Tab label="Filter" className="tab-header tab-header-left" />
          <Tab label="Results" className="tab-header tab-header-right" />
        </Tabs>
      </div>

      {/* Filter stays mounted, just hidden, while Results shows, so it keeps
          which section is open when switching between the tabs */}
      <div hidden={selectedTabIndex !== 0}>
        <AirportsByTerritoryFilterComponent value={filter} onChange={setFilter} onSearch={handleSearch} />
      </div>
      {selectedTabIndex === 1 && <AirportsByTerritoryResultsComponent />}
    </div>
  )
}
