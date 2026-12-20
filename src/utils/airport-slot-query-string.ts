import type { AirportSlot } from '../components/flight-search/AirportSlotComponent'
import type { AirportSearchParams } from '../hooks/useAirportSearch'
import type { ContinentCode } from '../models/continent.model'
import { splitCodes } from './query-string-utils'

// The flight search's airport slots, and the prefix of each in the url
export type AirportSlotName = 'from' | 'to' | 'either'

// A slot from the url, e.g. ?fromContinents=EU&fromCountries=UK&fromAirports=EGLL,LFPG
export function readAirportSlot(searchParams: URLSearchParams, name: AirportSlotName): AirportSlot {
  return {
    continentCodes: splitCodes(searchParams.get(`${name}Continents`) ?? ''),
    countryCodes: splitCodes(searchParams.get(`${name}Countries`) ?? ''),
    airportCodes: splitCodes(searchParams.get(`${name}Airports`) ?? ''),
  }
}

// Set a value in the url, or remove it if blank
function setOrDelete(searchParams: URLSearchParams, name: string, value: string) {
  if (value) {
    searchParams.set(name, value)
  } else {
    searchParams.delete(name)
  }
}

// Write a slot to the url; empty lists are left out. Continents and countries
// are sorted so the same search always gives the same url; airports keep the
// order they were picked in, which is the order of the chips
export function writeAirportSlot(searchParams: URLSearchParams, name: AirportSlotName, slot: AirportSlot) {
  setOrDelete(searchParams, `${name}Continents`, [...slot.continentCodes].sort().join(','))
  setOrDelete(searchParams, `${name}Countries`, [...slot.countryCodes].sort().join(','))
  setOrDelete(searchParams, `${name}Airports`, slot.airportCodes.join(','))
}

// The airport search for a slot, or undefined if nothing is chosen (meaning
// any airport)
export function airportSlotToSearchParams(slot: AirportSlot): AirportSearchParams | undefined {
  if (slot.continentCodes.length === 0 && slot.countryCodes.length === 0 && slot.airportCodes.length === 0) {
    return undefined
  }
  return {
    continentCodes: slot.continentCodes as ContinentCode[],
    countryCodes: slot.countryCodes,
    airportCodes: slot.airportCodes,
  }
}
