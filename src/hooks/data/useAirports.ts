import type { Airport } from "../../models/airport.model";
import { makeGenericAccessorHook } from "./makeGenericAccessorHook";

// code (ICAO) and iata are unique in our data (scripts/build-airports.js fails
// otherwise); names repeat (two Newcastle Airports, in South Africa and Australia)
export const useAirports = makeGenericAccessorHook<Airport, ['code', 'iata'], ['name', 'country', 'city']>('airports.json',
	{ uniqueKeys: ["code", "iata"], nonUniqueKeys: ["name", "country", "city"] }
);
