import dayjs from 'dayjs'
import type { DepartureDates } from '../components/flight-search/DepartureDatesComponent'

// A plain date ('2026-09-14') from the url, or null if missing or anything
// else, such as 'now' or a full time from older links
export function readPlainDate(value: string | null | undefined): string | null {
  if (value === null || value === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !dayjs(value).isValid()) {
    return null
  }
  return value
}

// Whether past flights are included (?past=1)
export function readIncludePast(value: string | null | undefined): boolean {
  return value === '1'
}

// The departure dates from the url (?departFrom=2026-09-14&departTo=2026-09-20&past=1)
export function readDepartureDates(searchParams: URLSearchParams): DepartureDates {
  return {
    from: readPlainDate(searchParams.get('departFrom')),
    to: readPlainDate(searchParams.get('departTo')),
    includePast: readIncludePast(searchParams.get('past')),
  }
}

// Write the departure dates to the url; an empty one is left out. past is
// only written without a from date: with one, it would make no difference
export function writeDepartureDates(searchParams: URLSearchParams, dates: DepartureDates) {
  if (dates.from) {
    searchParams.set('departFrom', dates.from)
  } else {
    searchParams.delete('departFrom')
  }
  if (dates.to) {
    searchParams.set('departTo', dates.to)
  } else {
    searchParams.delete('departTo')
  }
  if (dates.includePast && !dates.from) {
    searchParams.set('past', '1')
  } else {
    searchParams.delete('past')
  }
}

// The start of the from date and the end of the to date, at the user's local
// midnight. dayjs reads a plain date as local; new Date('2026-09-14') would
// read it as midnight UTC, which is the evening before in the Americas
export function departureDatesToRange(dates: DepartureDates): { from?: Date; to?: Date } {
  return {
    from: dates.from ? dayjs(dates.from).startOf('day').toDate() : undefined,
    to: dates.to ? dayjs(dates.to).endOf('day').toDate() : undefined,
  }
}
