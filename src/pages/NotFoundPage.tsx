import { Link } from 'react-router-dom'
import { newPageVisitState } from '../utils/page-visit'

export default function NotFoundTemp() {
  return (
    <div className="table-box">
      <div style={{padding:20}}>
        <h1>Page not found (temp)</h1>
        <p>The route you requested could not be found.</p>
        <nav>
          {/* a router path, like the menu (the router adds the site prefix);
              a new page visit, as going home is like a menu click */}
          <Link to="/" state={newPageVisitState()}>Return to home page</Link>
        </nav>
      </div>
    </div>
  )
}