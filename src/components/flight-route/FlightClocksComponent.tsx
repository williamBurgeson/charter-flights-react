import { useImperativeHandle, useState, type Ref } from 'react'
import dayjs from 'dayjs'
import './FlightClocksComponent.css'

// timeZone: its IANA name, e.g. 'Asia/Tokyo'
export type FlightClock = { label: string; timeZone: string }

// What the clocks show. The places can change too, as a plane's does
export type FlightClocksReading = { time: Date; clocks: FlightClock[] }

// For animation: new props would re-render everything around the clocks too
export type FlightClocksHandle = { show: (reading: FlightClocksReading) => void }

// The same moment, as the clocks read in different places
export default function FlightClocksComponent({ initialReading, ref }: {
  initialReading: FlightClocksReading
  ref?: Ref<FlightClocksHandle>
}) {
  const [{ time, clocks }, show] = useState(initialReading)
  useImperativeHandle(ref, () => ({ show }), [])

  return (
    <dl className="flight-clocks" aria-label="Local times">
      {clocks.map(({ label, timeZone }) => {
        const local = dayjs(time).tz(timeZone)
        return (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="flight-clock-time">{local.format('HH:mm')}</dd>
            <dd className="flight-clock-day">{local.format('ddd D MMM')}</dd>
          </div>
        )
      })}
    </dl>
  )
}
