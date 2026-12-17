import GameScene from './components/GameScene'
import LiveStatsPage from './components/LiveStatsPage'
import SeasonalTheme from './components/SeasonalTheme'
import './App.css'

function App() {
  const page = window.location.pathname.replace(/\/+$/, '').split('/').pop()

  return (
    <SeasonalTheme>
      {page === 'admin' ? (
        <LiveStatsPage admin />
      ) : page === 'stats' ? (
        <LiveStatsPage />
      ) : page === 'race' ? (
        <LiveStatsPage race />
      ) : (
        <GameScene initialLineCount={1} totalCarriages={8} parcelsPerCarriage={1} />
      )}
    </SeasonalTheme>
  )
}

export default App
