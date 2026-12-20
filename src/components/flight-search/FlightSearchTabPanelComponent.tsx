import { useState } from 'react'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Box from '@mui/material/Box'
import '../common/tabs.css'
import './FlightSearchTabPanelComponent.css'
import FlightSearchResultsComponent from './FlightSearchResultsComponent'
import FlightSearchCriteriaComponent from './FlightSearchCriteriaComponent'

function TabPanel({ children, value, index }: { children?: React.ReactNode; value: number; index: number }) {
  return value === index ? <Box sx={{ p: 2 }}>{children}</Box> : null
}

export default function FlightSearchTabPanelComponent() {
  // default to the right-hand tab (Results) by using index 1
  const [selectedTabIndex, setSelectedTabIndex] = useState(1)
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
            unsearched draft keeps its state when switching between the tabs */}
        <Box sx={{ p: 2 }} hidden={selectedTabIndex !== 0}>
          <div className="flight-search-tab-panel-criteria">
            <FlightSearchCriteriaComponent onSearch={() => setSelectedTabIndex(1)} />
          </div>
        </Box>
  <TabPanel value={selectedTabIndex} index={1}>
          <div className="flight-search-tab-panel-results">
            <FlightSearchResultsComponent />
          </div>
        </TabPanel>
      </Box>
    </div>
  )
}
