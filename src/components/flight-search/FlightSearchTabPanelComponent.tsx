import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Box from '@mui/material/Box'
import '../common/tabs.css'
import './FlightSearchTabPanelComponent.css'
import FlightSearchResultsComponent from './FlightSearchResultsComponent'
import FlightSearchCriteriaComponent from './FlightSearchCriteriaComponent'
import AppliedFiltersComponent from './AppliedFiltersComponent'
import { flightCriteriaKey, readFlightCriteria, writeFlightCriteria, type FlightCriteria } from '../../utils/flight-criteria-query-string'
import { toQueryString } from '../../utils/query-string-utils'
import { currentPageVisitState } from '../../utils/page-visit'

function TabPanel({ children, value, index }: { children?: React.ReactNode; value: number; index: number }) {
  return value === index ? <Box sx={{ p: 2 }}>{children}</Box> : null
}

export default function FlightSearchTabPanelComponent() {
  // default to the right-hand tab (Results) by using index 1
  const [selectedTabIndex, setSelectedTabIndex] = useState(1)

  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  // The criteria last searched, for the applied filters bar
  const criteria = readFlightCriteria(searchParams)

  // A chip was removed: search again with the rest, as Search does (a new
  // history entry, back to the first page, flights from now)
  const handleFiltersChange = (changed: FlightCriteria) => {
    const next = new URLSearchParams(searchParams)
    writeFlightCriteria(next, changed)
    next.delete('page')
    next.delete('asOf')
    navigate({ search: toQueryString(next) }, { state: currentPageVisitState() })
  }

  return (
    <div className="flight-search-tab-panel-component">
      <Box>
        <div className="tab-set">
          <Tabs value={selectedTabIndex} onChange={(_, v) => setSelectedTabIndex(v)} aria-label="flight search tabs" variant="scrollable" scrollButtons="auto">
            <Tab label="Criteria" className="tab-header tab-header-left" />
            <Tab label="Results" className="tab-header tab-header-right" />
          </Tabs>
        </div>

        {/* Criteria stays mounted, just hidden, while Results shows, so an
            unsearched draft keeps its state when switching between the tabs.
            The key is the criteria in the url: when they change from outside
            the draft (a chip removed, Back, a link), it starts again from
            them, rather than showing what was there before */}
        <Box sx={{ p: 2 }} hidden={selectedTabIndex !== 0}>
          <div className="flight-search-tab-panel-criteria">
            <FlightSearchCriteriaComponent key={flightCriteriaKey(searchParams)} onSearch={() => setSelectedTabIndex(1)} />
          </div>
        </Box>
  <TabPanel value={selectedTabIndex} index={1}>
          <div className="flight-search-tab-panel-results">
            <AppliedFiltersComponent criteria={criteria} onChange={handleFiltersChange} />
            <FlightSearchResultsComponent />
          </div>
        </TabPanel>
      </Box>
    </div>
  )
}
