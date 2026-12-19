// A time zone, as in public/timezones.json (generated from the CLDR data by
// scripts/build-timezones.js)
import type { EntityWithCode } from './entity-with-code.model';
import type { EntityWithName } from './entity-with-name.model';
import type { RecordEntity } from './record-entity';

export interface TimeZone extends RecordEntity, EntityWithCode, EntityWithName {
  // code: CLDR's short id, e.g. 'gblon' (usually 5 characters, but 3 to 8)
  // name: CLDR's description, e.g. 'London, United Kingdom'

  // The IANA tz database name, e.g. 'Europe/London': the name to give
  // Intl.DateTimeFormat as its timeZone option. 'Etc/Unknown' (code 'unk')
  // is a placeholder that Intl does not accept.
  iana: string;
}
