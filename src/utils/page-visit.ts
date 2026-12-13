import { generateGuid } from './generateGuid'

// A page visit is one arrival at a page: the first load, or a menu click.
// Every history entry carries the id of the visit it belongs to, in the
// navigation state (React Router keeps that in window.history.state.usr).
// AppRouter mounts the page fresh whenever the id changes, e.g. on a menu
// click, or on Back/Forward across one.

export type PageVisitState = { pageVisitId?: string }

// State for a navigation that starts a new visit (menu clicks)
export function newPageVisitState(): PageVisitState {
  return { pageVisitId: generateGuid() }
}

// State for a navigation within the current visit (map view, tabs, paging).
// Read from the browser's history rather than React, so callers can use it
// without depending on the current location.
export function currentPageVisitState(): PageVisitState {
  return { pageVisitId: window.history.state?.usr?.pageVisitId }
}

// The id of the visit for the entry the app was loaded on. Gives that entry an
// id the first time (it was not reached by an in-app navigation, so it has
// none). Reads it back if already set, so calling it twice gives the same id.
export function getOrCreateInitialPageVisitId(): string {
  const existing: string | undefined = window.history.state?.usr?.pageVisitId
  if (existing !== undefined) {
    return existing
  }

  const id = generateGuid()
  const historyState = window.history.state ?? {}
  window.history.replaceState({ ...historyState, usr: { ...historyState.usr, pageVisitId: id } }, '')
  return id
}
