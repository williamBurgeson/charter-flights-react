import { useNavigate, useSearchParams } from 'react-router-dom'
import { toQueryString } from '../../utils/query-string-utils'
import { currentPageVisitState } from '../../utils/page-visit'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Box from '@mui/material/Box'
import '../common/tabs.css'
import './AirportSearchTabPanelComponent.css'
import NearestAirportsTabComponent from './NearestAirportsTabComponent'
import AirportsMapTabComponent from './AirportsMapTabComponent'
import AirportsByTerritoryComponent from './AirportsByTerritoryComponent'

function TabPanel({ children, value, index }: { children?: React.ReactNode; value: number; index: number }) {
  return value === index ? <Box sx={{ p: 2 }}>{children}</Box> : null
}

// Tab names as they appear in the url (?tab=...), in display order
const tabNames = ['map', 'territories', 'point']
const defaultTabIndex = 0

export default function AirportSearchTabPanelComponent() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const tabIndexFromUrl = tabNames.indexOf(searchParams.get('tab') ?? '')
  const selectedTabIndex = tabIndexFromUrl === -1 ? defaultTabIndex : tabIndexFromUrl

  const setSelectedTabIndex = (index: number) => {
    const next = new URLSearchParams(searchParams)
    next.set('tab', tabNames[index])
    navigate({ search: toQueryString(next) }, { state: currentPageVisitState() })
  }

  return (
    <div className="airport-search-tab-panel-component">
      <Box className="airport-search-tab-panel-box">
        <div className="tab-set">
          <Tabs value={selectedTabIndex} onChange={(_, v) => setSelectedTabIndex(v)} aria-label="example tabs" variant="scrollable" scrollButtons="auto">
            <Tab label="by Map" className="tab-header tab-header-left" />
            <Tab label="By Territories" className="tab-header tab-header-inner" />
            <Tab label="From Point" className="tab-header tab-header-right" />
          </Tabs>
        </div>

        <TabPanel value={selectedTabIndex} index={0}>
          <div className="airport-search-tab-panel-by-maps">
            <AirportsMapTabComponent />
          </div>
        </TabPanel>
        <TabPanel value={selectedTabIndex} index={1}>
          <div className="airport-search-tab-panel-by-territories">
            <AirportsByTerritoryComponent />
          </div>
        </TabPanel>
        <TabPanel value={selectedTabIndex} index={2}>
          <div className="airport-search-tab-panel-from-point">
            <NearestAirportsTabComponent />
          </div>
        </TabPanel>
      </Box>
    </div>
  )
}
