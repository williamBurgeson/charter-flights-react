/**
 * useFlightTimeCalculator
 * React translation of the Angular FlightTimeCalculatorService.
 * 
 * Purely computational — no side effects or React state.
 * Returns a small API object with the same public methods.
 */

import { useMemo, useCallback } from 'react'
import { flightMinutes } from '../utils/flight-minutes'

export function useFlightTimeCalculator() {

  /** Estimate total flight time in minutes, including time on the ground. */
  const calculateFlightTimeMinutes = useCallback((distanceKm: number): number => flightMinutes(distanceKm), []);

  /**
   * Return a structured breakdown: { hours, minutes }.
   */
  const calculateFlightTime = useCallback((distanceKm: number): { hours: number; minutes: number } => {
    const totalMinutes = calculateFlightTimeMinutes(distanceKm);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return { hours, minutes };
  }, [calculateFlightTimeMinutes]);

  /**
   * Compute estimated arrival time given a departure Date or ISO string.
   */
  const getArrivalTime = useCallback((departure: Date | string, distanceKm: number): Date => {
    const dep =
      typeof departure === "string"
        ? new Date(departure)
        : new Date(departure.getTime());

    if (!isFinite(dep.getTime())) return dep;

    const arrivalMs = dep.getTime() + calculateFlightTimeMinutes(distanceKm) * 60_000; // convert to ms

    return new Date(arrivalMs);
  }, [calculateFlightTimeMinutes]);

  // Memoize the returned API so function identities are stable between renders.
  return useMemo(
    () => ({
      calculateFlightTimeMinutes,
      calculateFlightTime,
      getArrivalTime,
    }),
    [calculateFlightTimeMinutes, calculateFlightTime, getArrivalTime],
  );
}
export default useFlightTimeCalculator;