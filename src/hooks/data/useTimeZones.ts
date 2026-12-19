import type { TimeZone } from '../../models/timezone.model';
import { makeGenericAccessorHook } from './makeGenericAccessorHook';

// Lookups such as getByCode('gblon') and getByIana('Europe/London'); all three
// keys are unique in the data (the build script checks the codes)
export const useTimeZones = makeGenericAccessorHook<TimeZone, ['code', 'name', 'iana'], []>('timezones.json',
  { uniqueKeys: ['code', 'name', 'iana'] as const, nonUniqueKeys: [] as const });
