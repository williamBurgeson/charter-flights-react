import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import '../common/tabs.css'
import './BookFlightComponent.css'
import AirportPickerComponent from '../airport-search/AirportPickerComponent'
import DepartureTimeComponent, { type DepartureTime } from './DepartureTimeComponent'
import type { Airport } from '../../models/airport.model'
import { useFlights } from '../../hooks/data/useFlights'
import { useDistanceCalculator } from '../../hooks/useDistanceCalculator'
import useFlightTimeCalculator from '../../hooks/useFlightTimeCalculator'
import { writeFlightCriteria } from '../../utils/flight-criteria-query-string'
import { toQueryString } from '../../utils/query-string-utils'
import { newPageVisitState } from '../../utils/page-visit'
import type { BookedFlightState } from '../../utils/booked-flight-notice'

// The tabs, in the order they are filled in
const departTab = 0
const destinationTab = 1
const dateTab = 2

const emptyDepartureTime: DepartureTime = { date: null, time: null, departsAt: null }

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
  const [departureTime, setDepartureTime] = useState<DepartureTime>(emptyDepartureTime)

  // Why the last airport clicked for the destination wasn't taken, if it wasn't
  const [destinationMessage, setDestinationMessage] = useState<string | null>(null)

  // A new departure moves on to the destination. If it is the airport already
  // chosen as the destination, that destination no longer makes sense. The
  // time is local to the departure airport, so a different airport means
  // choosing it again
  const chooseDeparture = (airport: Airport) => {
    if (airport.code !== departure?.code) {
      setDepartureTime(emptyDepartureTime)
    }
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

  const { create: createFlight } = useFlights()
  const { calculateDistance } = useDistanceCalculator()
  const { calculateFlightTimeMinutes, getArrivalTime } = useFlightTimeCalculator()
  const navigate = useNavigate()

  // While the flight is being created, so it can't be booked twice
  const [isBooking, setIsBooking] = useState(false)
  const [bookingMessage, setBookingMessage] = useState<string | null>(null)

  const departsAt = departureTime.departsAt
  const canBook = departure !== null && destination !== null && departsAt !== null &&
    departsAt > new Date() && !isBooking

  // Create the flight, then show it on the flight search: from this airport,
  // to that one, on the day it leaves as the user's own clock sees it (the
  // search's dates are the user's, which can differ from the departure
  // airport's: 01:00 on the 26th in Tokyo is still the 25th in London)
  const handleBook = async () => {
    if (departure === null || destination === null || departsAt === null) {
      return
    }
    // Checked again here: the time may have passed while the page was open
    if (departsAt <= new Date()) {
      setBookingMessage('That time has already passed: choose a later one')
      return
    }

    setIsBooking(true)
    const distanceKm = calculateDistance(departure, destination)
    await createFlight({
      originAirportCode: departure.code,
      originAirportName: departure.name,
      originAirportIata: departure.iata,
      destinationAirportCode: destination.code,
      destinationAirportName: destination.name,
      destinationAirportIata: destination.iata,
      departureTime: departsAt,
      arrivalTime: getArrivalTime(departsAt, distanceKm),
      distanceKm,
      durationMinutes: calculateFlightTimeMinutes(distanceKm),
    })

    const userDate = dayjs(departsAt).format('YYYY-MM-DD')
    const search = new URLSearchParams()
    const emptySlot = { continentCodes: [], countryCodes: [], airportCodes: [] }
    writeFlightCriteria(search, {
      from: { ...emptySlot, airportCodes: [departure.iata] },
      to: { ...emptySlot, airportCodes: [destination.iata] },
      either: emptySlot,
      dates: { from: userDate, to: userDate, includePast: false },
    })
    const state: BookedFlightState = {
      ...newPageVisitState(),
      bookedFlight: {
        flight: { originAirportIata: departure.iata, destinationAirportIata: destination.iata, departureTime: departsAt },
        departsLocal: `${departureTime.time} on ${dayjs(departureTime.date).format('ddd D MMM')}`,
        departurePlace: departure.city || departure.name,
      },
    }
    navigate({ pathname: '/flight-search', search: toQueryString(search) }, { state })
  }

  // The Date tab label once both parts are chosen, e.g. "Date: 25/12 09:00"
  const dateLabel = departureTime.date !== null && departureTime.time !== null
    ? `Date: ${departureTime.date.slice(8, 10)}/${departureTime.date.slice(5, 7)} ${departureTime.time}`
    : 'Date'

  return (
    <div className="book-flight">
      <div className="book-flight-actions">
        <Button variant="contained" size="small" disabled={!canBook} onClick={handleBook}>Book Flight</Button>
      </div>
      {bookingMessage &&
        <Typography className="book-flight-message" color="error">{bookingMessage}</Typography>
      }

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
              selectedAirportCodes={departure ? [departure.iata] : []}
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
              selectedAirportCodes={destination ? [destination.iata] : []}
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
            onChange={(changed) => {
              setBookingMessage(null)
              setDepartureTime(changed)
            }}
          />
        }
      </div>
    </div>
  )
}
