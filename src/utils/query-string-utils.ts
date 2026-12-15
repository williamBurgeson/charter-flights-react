// Read a number from the query string; null if missing or not a number
export function readNumber(searchParams: URLSearchParams, name: string): number | null {
  const raw = searchParams.get(name)
  if (raw === null || raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

// A comma-separated list of codes from the url (e.g. ?countries=FR,UK) as a
// list; empty if blank. Unknown codes are kept: they simply match nothing.
export function splitCodes(value: string): string[] {
  return value.split(',').map((c) => c.trim()).filter((c) => c !== '')
}

// The query string for the url, with commas left readable
// (?countries=FR,UK rather than ?countries=FR%2CUK). URLSearchParams encodes
// commas, but they are allowed as they are in a query string. Without the
// leading '?'. Use with navigate({ search }) rather than setSearchParams,
// which would encode them again.
export function toQueryString(searchParams: URLSearchParams): string {
  return searchParams.toString().replace(/%2C/gi, ',')
}
