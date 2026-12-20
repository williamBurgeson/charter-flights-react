import { useEffect, useState } from 'react'
import dayjs, { type Dayjs } from 'dayjs'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { TimePicker } from '@mui/x-date-pickers/TimePicker'
import { useTimeZones } from '../../hooks/data/useTimeZones'
import { useDistanceCalculator } from '../../hooks/useDistanceCalculator'
import useFlightTimeCalculator from '../../hooks/useFlightTimeCalculator'
import type { Airport } from '../../models/airport.model'

// When the flight leaves, as the clock reads at the departure airport: a plain
// date ('2026-12-25') and time ('09:00'), or null until chosen. departsAt is
// the exact moment those mean at the departure airport, once both are chosen
export type DepartureTime = {
  date: string | null
  time: string | null
  departsAt: Date | null
}

type Props = {
  departure: Airport
  destination: Airport
  // What to show as chosen; the host owns it
  value: DepartureTime
  // Each change, with both parts as they would be after it
  onChange: (value: DepartureTime) => void
}

// The exact moment of a local date and time in a time zone, e.g. 09:00 on
// 25 Dec in Asia/Tokyo. This is the step Intl can't do: dayjs's timezone
// plugin works out the offset in force at that date and time
function toDepartureInstant(value: { date: string | null; time: string | null }, ianaTimeZone: string): Dayjs | null {
  if (value.date === null || value.time === null) {
    return null
  }
  return dayjs.tz(`${value.date}T${value.time}`, ianaTimeZone)
}

// A picker's value as a plain date or time, or null if empty or not complete
// yet (while typing, the pickers report invalid values)
function toPlain(d: Dayjs | null, format: string): string | null {
  if (d === null || !d.isValid()) {
    return null
  }
  return d.format(format)
}

// Choosing the departure date and time, in the departure airport's local time,
// with the estimated arrival in the destination's local time.
// Only displays and reports changes; the host decides when to book.
export default function DepartureTimeComponent({ departure, destination, value, onChange }: Props) {
  // The two airports' time zones, as IANA names for dayjs
  const { getByCode: getTimeZoneByCode } = useTimeZones()
  const [departureZone, setDepartureZone] = useState<string | null>(null)
  const [destinationZone, setDestinationZone] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const from = await getTimeZoneByCode(departure.timeZone)
      const to = await getTimeZoneByCode(destination.timeZone)
      if (cancelled) {
        return
      }
      setDepartureZone(from?.iana ?? null)
      setDestinationZone(to?.iana ?? null)
    }
    load()
    return () => { cancelled = true }
  }, [departure.timeZone, destination.timeZone, getTimeZoneByCode])

  const { calculateDistance } = useDistanceCalculator()
  const { calculateFlightTimeMinutes, getArrivalTime } = useFlightTimeCalculator()

  if (departureZone === null || destinationZone === null) {
    return <Typography>Loading time zones...</Typography>
  }

  // Today at the departure airport: no earlier date can be chosen
  const todayThere = dayjs().tz(departureZone).format('YYYY-MM-DD')

  const departureInstant = toDepartureInstant(value, departureZone)

  // Report a change to the date or time, with the moment it now means
  const change = (changed: { date: string | null; time: string | null }) => {
    onChange({ ...changed, departsAt: toDepartureInstant(changed, departureZone)?.toDate() ?? null })
  }
  const isInPast = departureInstant !== null && departureInstant.isBefore(dayjs())

  const distanceKm = calculateDistance(departure, destination)
  const flightMinutes = calculateFlightTimeMinutes(distanceKm)
  const arrival = departureInstant === null
    ? null
    : dayjs(getArrivalTime(departureInstant.toDate(), distanceKm)).tz(destinationZone)

  // The same moment on the user's own clock, if that is in a different zone
  const userZone = dayjs.tz.guess()
  const showUserTime = departureInstant !== null && userZone !== departureZone

  return (
    <Stack spacing={2}>
      <Typography className="book-flight-chosen">
        Times are local to {departure.city || departure.name} ({departure.iata})
      </Typography>

      <DatePicker
        label="Departure date"
        value={value.date === null ? null : dayjs(value.date)}
        minDate={dayjs(todayThere)}
        onChange={(d) => change({ date: toPlain(d, 'YYYY-MM-DD'), time: value.time })}
      />
      {/* 24 hour clock; the time is only a clock reading here, so the date
          it is shown against doesn't matter */}
      <TimePicker
        label="Departure time"
        ampm={false}
        value={value.time === null ? null : dayjs(`2000-01-01T${value.time}`)}
        onChange={(t) => change({ date: value.date, time: toPlain(t, 'HH:mm') })}
      />

      {isInPast &&
        <Typography color="error">
          That time has already passed in {departure.city || departure.name}
        </Typography>
      }

      <Typography color="text.secondary">
        Flight time about {Math.floor(flightMinutes / 60)}h {flightMinutes % 60}m ({Math.round(distanceKm)} km)
      </Typography>

      {arrival !== null && !isInPast &&
        <Typography>
          Arrives about {arrival.format('HH:mm')} on {arrival.format('ddd D MMM')}, local time in {destination.city || destination.name} ({destination.iata})
        </Typography>
      }
      {showUserTime && !isInPast &&
        <Typography color="text.secondary">
          Departs {departureInstant.tz(userZone).format('HH:mm [on] ddd D MMM')} your time
        </Typography>
      }
    </Stack>
  )
}
