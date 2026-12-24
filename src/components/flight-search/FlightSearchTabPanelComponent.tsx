import { useEffect, useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import Link from '@mui/material/Link'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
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
import { currentPageVisitState, newPageVisitState } from '../../utils/page-visit'
import { flightRouteUrl } from '../../utils/flight-route-url'
import { readBookedFlightNotice } from '../../utils/booked-flight-notice'

function TabPanel({ children, value, index }: { children?: React.ReactNode; value: number; index: number }) {
  return value === index ? <Box sx={{ p: 2 }}>{children}</Box> : null
}

export default function FlightSearchTabPanelComponent() {
  // default to the right-hand tab (Results) by using index 1
  const [selectedTabIndex, setSelectedTabIndex] = useState(1)

  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  // A flight just booked, passed in the navigation state by the booking page:
  // read once, shown as a toast
  const location = useLocation()
  const [bookedFlight] = useState(() => readBookedFlightNotice(location.state))
  const [routeVisit] = useState(newPageVisitState)
  const [showBookedToast, setShowBookedToast] = useState(bookedFlight !== null)

  // Then take it out of the history entry, keeping the page visit, so Back,
  // Forward or a reload don't announce the booking again
  useEffect(() => {
    if (bookedFlight === null) {
      return
    }
    navigate({ search: window.location.search }, { replace: true, state: currentPageVisitState() })
  }, [bookedFlight, navigate])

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

      {bookedFlight &&
        <Snackbar open={showBookedToast} autoHideDuration={10000} onClose={() => setShowBookedToast(false)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
          <Alert severity="success" variant="filled" onClose={() => setShowBookedToast(false)}>
            Flight booked: {bookedFlight.flight.originAirportIata} to {bookedFlight.flight.destinationAirportIata},
            departing {bookedFlight.departsLocal} ({bookedFlight.departurePlace} time).{' '}
            <Link component={RouterLink} to={flightRouteUrl(bookedFlight.flight)} state={routeVisit} color="inherit">
              Flight animation
            </Link>
          </Alert>
        </Snackbar>
      }
    </div>
  )
}
