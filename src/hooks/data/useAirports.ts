import type { Airport } from "../../models/airport.model";
import { makeGenericAccessorHook } from "./makeGenericAccessorHook";

export const useAirports = makeGenericAccessorHook<Airport, ['code', 'name'], ['country', 'city']>('airports.json',
	{ uniqueKeys: ["code", "name"], nonUniqueKeys: ["country", "city"] }
);
