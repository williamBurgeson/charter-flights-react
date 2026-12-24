import './AppliedFiltersComponent.css'
import { useEffect, useState } from 'react'
import dayjs from 'dayjs'
import Chip from '@mui/material/Chip'
import Button from '@mui/material/Button'
import { useContinents } from '../../hooks/data/useContinents'
import { useTerritories } from '../../hooks/data/useTerritories'
import { useAirports } from '../../hooks/data/useAirports'
import type { ContinentCode } from '../../models/continent.model'
import type { AirportSlot } from './AirportSlotComponent'
import type { FlightCriteria } from '../../utils/flight-criteria-query-string'

type SlotName = 'from' | 'to' | 'either'

const slotNames: SlotName[] = ['from', 'to', 'either']
const slotLabels: Record<SlotName, string> = { from: 'From', to: 'To', either: 'Either' }

type Props = {
  // The criteria last searched
  criteria: FlightCriteria
  // A chip was removed, or Clear all clicked, with the criteria as they would
  // be after it; the host decides how to search again
  onChange: (criteria: FlightCriteria) => void
}

// One chip for each criterion of the search, which can each be removed on its
// own, plus Clear all. Shows nothing when there are no criteria.
export default function AppliedFiltersComponent({ criteria, onChange }: Props) {
  // Names to show for the codes: continent and territory names, and IATA codes for
  // the ICAO ones in old links. Until they load, a chip shows the code itself
  const { getByCodeValues: getContinentsByCode } = useContinents()
  const { getByCodeValues: getTerritoriesByCode } = useTerritories()
  const { getByCodeValues: getAirportsByCode } = useAirports()
  const [labelForCode, setLabelForCode] = useState<Map<string, string>>(new Map())

  // The codes as plain strings, so the effect only runs when they change
  // (the criteria object is new on every render)
  const allSlots = slotNames.map((name) => criteria[name])
  const continentCodes = [...new Set(allSlots.flatMap((s) => s.continentCodes))].join(',')
  const countryCodes = [...new Set(allSlots.flatMap((s) => s.countryCodes))].join(',')
  const airportCodes = [...new Set(allSlots.flatMap((s) => s.airportCodes))].join(',')

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const split = (codes: string) => (codes ? codes.split(',') : [])
      const continents = await getContinentsByCode(split(continentCodes) as ContinentCode[])
      const territories = await getTerritoriesByCode(split(countryCodes))
      const airports = await getAirportsByCode(split(airportCodes))
      if (cancelled) {
        return
      }
      // Kept apart by a prefix: a continent and a territory could share a code
      setLabelForCode(new Map([
        ...continents.map((c) => [`continent:${c.code}`, c.name] as const),
        ...territories.map((t) => [`country:${t.code}`, t.name] as const),
        ...airports.map((a) => [`airport:${a.code}`, a.iata] as const),
      ]))
    }
    load()
    return () => { cancelled = true }
  }, [continentCodes, countryCodes, airportCodes, getContinentsByCode, getTerritoriesByCode, getAirportsByCode])

  const label = (kind: string, code: string) => labelForCode.get(`${kind}:${code}`) ?? code

  // The criteria with one slot changed
  const withSlot = (name: SlotName, slot: AirportSlot): FlightCriteria => ({ ...criteria, [name]: slot })

  const chips: { key: string; label: string; onDelete: () => void }[] = []

  for (const name of slotNames) {
    const slot = criteria[name]
    for (const code of slot.continentCodes) {
      chips.push({
        key: `${name}-continent-${code}`,
        label: `${slotLabels[name]}: ${label('continent', code)}`,
        onDelete: () => onChange(withSlot(name, { ...slot, continentCodes: slot.continentCodes.filter((c) => c !== code) })),
      })
    }
    for (const code of slot.countryCodes) {
      chips.push({
        key: `${name}-country-${code}`,
        label: `${slotLabels[name]}: ${label('country', code)}`,
        onDelete: () => onChange(withSlot(name, { ...slot, countryCodes: slot.countryCodes.filter((c) => c !== code) })),
      })
    }
    for (const code of slot.airportCodes) {
      chips.push({
        key: `${name}-airport-${code}`,
        label: `${slotLabels[name]}: ${label('airport', code)}`,
        onDelete: () => onChange(withSlot(name, { ...slot, airportCodes: slot.airportCodes.filter((c) => c !== code) })),
      })
    }
  }

  const { dates } = criteria
  if (dates.from) {
    chips.push({
      key: 'depart-from',
      label: `Departing from ${dayjs(dates.from).format('DD/MM/YYYY')}`,
      onDelete: () => onChange({ ...criteria, dates: { ...dates, from: null } }),
    })
  }
  if (dates.to) {
    chips.push({
      key: 'depart-to',
      label: `Departing to ${dayjs(dates.to).format('DD/MM/YYYY')}`,
      onDelete: () => onChange({ ...criteria, dates: { ...dates, to: null } }),
    })
  }
  // Past flights only make a difference without a from date
  if (dates.includePast && !dates.from) {
    chips.push({
      key: 'include-past',
      label: 'Including past flights',
      onDelete: () => onChange({ ...criteria, dates: { ...dates, includePast: false } }),
    })
  }

  if (chips.length === 0) {
    return null
  }

  const handleClearAll = () => {
    const emptySlot: AirportSlot = { continentCodes: [], countryCodes: [], airportCodes: [] }
    onChange({ from: emptySlot, to: emptySlot, either: emptySlot, dates: { from: null, to: null, includePast: false } })
  }

  return (
    <div className="applied-filters">
      {chips.map((c) => (
        <Chip key={c.key} label={c.label} size="small" color="primary" variant="outlined" onDelete={c.onDelete} />
      ))}
      <Button size="small" onClick={handleClearAll}>Clear all</Button>
    </div>
  )
}
