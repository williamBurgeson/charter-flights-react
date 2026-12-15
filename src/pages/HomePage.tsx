import FlightSearchResultsComponent from "../components/flight-search/FlightSearchResultsComponent"
import HomeHeaderComponent from "../components/home/HomeHeaderComponent"

// The home page shows the same flight list as the Flight Search page, from
// now, with the same page size (6), so its pages follow on from Flight Search's
function HomePage() {
  return (
    <div className="table-box">
      <HomeHeaderComponent />
      <div className="table-header">
        <FlightSearchResultsComponent />
      </div>
    </div>
  )
}

export default HomePage
