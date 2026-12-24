const groundMinutes = 30 // taxiing, queuing and lining up, however short the flight
const climbAndDescentKm = 400 // both together
const climbAndDescentKmh = 550 // on average
const cruiseKmh = 900

// About how long a jet takes, from leaving the gate to arriving at the other. Short
// flights are slower for their distance: most of one is spent climbing and descending
export function flightMinutes(distanceKm: number): number {
  if (!isFinite(distanceKm) || distanceKm <= 0) {
    return groundMinutes
  }
  const slowKm = Math.min(distanceKm, climbAndDescentKm)
  const hoursInAir = slowKm / climbAndDescentKmh + (distanceKm - slowKm) / cruiseKmh
  return Math.round(hoursInAir * 60) + groundMinutes
}
