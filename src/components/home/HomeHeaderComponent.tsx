import './HomeHeaderComponent.css'

// Header area at the top of the home page, above the flight list
export default function HomeHeaderComponent() {
  return (
    <div className="home-header">
      <h1>Upcoming Flights</h1>
      <h2 className="home-header-tagline">Taking you where you need to go</h2>
    </div>
  )
}
