// Read a number from the query string; null if missing or not a number
export function readNumber(searchParams: URLSearchParams, name: string): number | null {
  const raw = searchParams.get(name)
  if (raw === null || raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}
