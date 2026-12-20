import { useState } from 'react'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Typography from '@mui/material/Typography'
import '../common/tabs.css'
import './BookFlightComponent.css'
import AirportPickerComponent from '../airport-search/AirportPickerComponent'
import DepartureTimeComponent, { type DepartureTime } from './DepartureTimeComponent'
import type { Airport } from '../../models/airport.model'

// The tabs, in the order they are filled in
const departTab = 0
const destinationTab = 1
const dateTab = 2

// An airport as a line of text, e.g. "London Heathrow Airport (LHR), London, UK"
function describeAirport(airport: Airport): string {
  const place = [airport.city, airport.country].filter((s) => s !== '').join(', ')
  return `${airport.name} (${airport.iata}), ${place}`
}

// Booking a charter flight, one step per tab: where from, where to, and when.
// Each tab is disabled until the one before it is filled in.
export default function BookFlightComponent() {
  const [selectedTabIndex, setSelectedTabIndex] = useState(departTab)

  const [departure, setDeparture] = useState<Airport | null>(null)
  const [destination, setDestination] = useState<Airport | null>(null)
  const [departureTime, setDepartureTime] = useState<DepartureTime>({ date: null, time: null })

  // Why the last airport clicked for the destination wasn't taken, if it wasn't
  const [destinationMessage, setDestinationMessage] = useState<string | null>(null)

  // A new departure moves on to the destination. If it is the airport already
  // chosen as the destination, that destination no longer makes sense
  const chooseDeparture = (airport: Airport) => {
    setDeparture(airport)
    if (destination?.code === airport.code) {
      setDestination(null)
    }
    setSelectedTabIndex(destinationTab)
  }

  // Without a departure the later tabs are disabled, so the page goes back
  // to the first one
  const clearDeparture = () => {
    setDeparture(null)
    setSelectedTabIndex(departTab)
  }

  const chooseDestination = (airport: Airport) => {
    if (airport.code === departure?.code) {
      setDestinationMessage(`${airport.iata} is the departure airport: choose somewhere else`)
      return
    }
    setDestinationMessage(null)
    setDestination(airport)
    setSelectedTabIndex(dateTab)
  }

  // Without a destination the Date tab is disabled, so stay on this one
  const clearDestination = () => {
    setDestinationMessage(null)
    setDestination(null)
  }

  // The Date tab label once both parts are chosen, e.g. "Date: 25/12 09:00"
  const dateLabel = departureTime.date !== null && departureTime.time !== null
    ? `Date: ${departureTime.date.slice(8, 10)}/${departureTime.date.slice(5, 7)} ${departureTime.time}`
    : 'Date'

  return (
    <div className="book-flight">
      <div className="tab-set">
        <Tabs value={selectedTabIndex} onChange={(_, v) => setSelectedTabIndex(v)} aria-label="booking steps">
          <Tab label={departure ? `Depart: ${departure.iata}` : 'Depart'} className="tab-header tab-header-left" />
          <Tab label={destination ? `Destination: ${destination.iata}` : 'Destination'}
            className="tab-header tab-header-inner" disabled={departure === null} />
          <Tab label={dateLabel} className="tab-header tab-header-right"
            disabled={departure === null || destination === null} />
        </Tabs>
      </div>

      <div className="book-flight-step">
        {selectedTabIndex === departTab &&
          <>
            <Typography className="book-flight-chosen">
              {departure ? describeAirport(departure) : 'Where is the flight leaving from?'}
            </Typography>
            <AirportPickerComponent
              single
              selectedAirportCodes={departure ? [departure.code] : []}
              onAirportClick={chooseDeparture}
              onRemove={clearDeparture}
              onClear={clearDeparture}
            />
          </>
        }

        {selectedTabIndex === destinationTab &&
          <>
            <Typography className="book-flight-chosen">
              {destination ? describeAirport(destination) : 'Where is the flight going to?'}
            </Typography>
            {destinationMessage &&
              <Typography className="book-flight-message" color="error">{destinationMessage}</Typography>
            }
            <AirportPickerComponent
              single
              selectedAirportCodes={destination ? [destination.code] : []}
              onAirportClick={chooseDestination}
              onRemove={clearDestination}
              onClear={clearDestination}
            />
          </>
        }

        {selectedTabIndex === dateTab && departure !== null && destination !== null &&
          <DepartureTimeComponent
            departure={departure}
            destination={destination}
            value={departureTime}
            onChange={setDepartureTime}
          />
        }
      </div>
    </div>
  )
}
