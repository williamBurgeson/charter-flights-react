import './AirportsByTerritoryComponent.css'
// import CurrentPositionSelectorComponent from './CurrentPositionSelectorComponent'
// import type { GeoPoint } from '../../models/geo-types'
// import { useState } from 'react'
// import NearestAirportsTableComponent from './NearestAirportsTableComponent'

export default function AirportsByTerritoryComponent() {
  // const [currentPosition, setCurrentPosition] = useState<GeoPoint | null>(null)

  return (
    <div className="airports-by-territory">
      <div className="airports-by-territory-header">Airports by Territory</div>
      {/* <CurrentPositionSelectorComponent onPositionSelected={(p) => setCurrentPosition(p)} />
      <NearestAirportsTableComponent currentPosition={currentPosition}  /> */}
    </div>
  )
}