import type { EntityWithCode } from './entity-with-code.model';
import type { EntityWithName } from './entity-with-name.model';
import type { GeoPoint } from './geo-types';
import type { RecordEntity } from './record-entity';

// An airport, as in public/airports.json (generated from OurAirports by
// scripts/build-airports.js). Only large and medium airports with both an
// IATA and an ICAO code are included.
export interface Airport extends RecordEntity, EntityWithCode, EntityWithName, GeoPoint {
  // code: the ICAO code, e.g. 'EGLL' (unique), the airport's identity across the app
  // name: the full name, e.g. 'London Heathrow Airport' (not always unique)

  iata: string; // the IATA code, e.g. 'LHR' (unique), the one shown to users
  city: string; // empty for a few airports with no town given
  country: string; // territory code (ISO 3166-1 alpha-2, except 'UK' for GB), e.g. 'UK', 'US'
  type: AirportType;
  scheduledService: boolean; // whether airlines fly there on a timetable
  timeZone: string; // CLDR short time zone code, e.g. 'gblon' (see TimeZone)
  elevationFt?: number; // missing for a few airports
}

// OurAirports' size class: large hubs, and significant regional or business
// airports (which may have no scheduled service, e.g. Biggin Hill)
export type AirportType = 'large' | 'medium';
