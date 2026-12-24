import { useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import HomePage from '../pages/HomePage'
import MapPage from '../pages/MapPage'
import NotFoundPage from '../pages/NotFoundPage'
import AirportSearchPage from '../pages/AirportSearchPage'
import FlightSearchPage from '../pages/FlightSearchPage'
import BookFlightPage from '../pages/BookFlightPage'
import FlightRoutePage from '../pages/FlightRoutePage'
import AcknowledgementsPage from '../pages/AcknowledgementsPage'
import type { SuspenseResource } from '../utils/suspense-resource'
import { getOrCreateInitialPageVisitId, type PageVisitState } from '../utils/page-visit'
import { EmptyPage } from '../pages/EmptyPage'

export default function AppRouter({ suspenseResource }: { suspenseResource: SuspenseResource }) {
  // suspend the router until seeding completes
  suspenseResource.read()

  console.log('AppRouter rendering with base href:', location.href)

  // Mount the page fresh whenever the page visit changes (see page-visit.ts):
  // a menu click, or Back/Forward across one. Navigations within a visit (the
  // map writing its view, tab clicks, paging) carry the same id, so the page
  // stays as it is. The entry the app was loaded on gets its id here.
  const routerLocation = useLocation()
  const [initialPageVisitId] = useState(getOrCreateInitialPageVisitId)
  const pageVisitId = (routerLocation.state as PageVisitState | null)?.pageVisitId ?? initialPageVisitId

  return (
    <Routes key={pageVisitId}>
      <Route path={`/`} index element={<HomePage />} />
      <Route path={`/map`} element={<MapPage />} />
      <Route path={`/airports`} element={<AirportSearchPage />} />
      <Route path={`/flight-search`} element={<FlightSearchPage />} />
      <Route path={`/book-flight`} element={<BookFlightPage />} />
      <Route path={`/flight-route`} element={<FlightRoutePage />} />
      <Route path={`/acknowledgements`} element={<AcknowledgementsPage />} />
      <Route path={`/empty`} element={<EmptyPage />} />
      <Route path="/*`}" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
