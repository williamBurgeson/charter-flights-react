import { useState } from 'react'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import '../common/tabs.css'
import './AirportsByTerritoryComponent.css'
import AirportsByTerritoryFilterComponent from './AirportsByTerritoryFilterComponent'
import AirportsByTerritoryResultsComponent from './AirportsByTerritoryResultsComponent'

export default function AirportsByTerritoryComponent() {
  // default to the right-hand tab (Results) by using index 1
  const [selectedTabIndex, setSelectedTabIndex] = useState(1)

  return (
    <div className="airports-by-territory">
      <div className="tab-set">
        <Tabs value={selectedTabIndex} onChange={(_, v) => setSelectedTabIndex(v)} aria-label="airports by territory tabs">
          <Tab label="Filter" className="tab-header tab-header-left" />
          <Tab label="Results" className="tab-header tab-header-right" />
        </Tabs>
      </div>

      {/* Filter stays mounted, just hidden, while Results shows, so an unsearched
          draft filter keeps its state when switching between the tabs */}
      <div hidden={selectedTabIndex !== 0}>
        <AirportsByTerritoryFilterComponent onSearch={() => setSelectedTabIndex(1)} />
      </div>
      {selectedTabIndex === 1 && <AirportsByTerritoryResultsComponent />}
    </div>
  )
}
