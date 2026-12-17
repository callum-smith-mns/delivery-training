import { useEffect, useState } from 'react'
import { rankRaceTeams } from '../stats/race'
import './LiveRace.css'

function duration(seconds) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

function RaceCar() {
  return <svg viewBox="0 0 80 38" aria-hidden="true">
    <path d="M6 22 17 18 27 5h25l12 13 10 4v9H6Z" fill="currentColor" />
    <path d="m31 9-7 10h32L48 9Z" fill="#13243b" />
    <path d="M40 8v12" stroke="currentColor" strokeWidth="3" />
    <circle cx="21" cy="30" r="7" fill="#0b1322" stroke="#dbe8f5" strokeWidth="3" />
    <circle cx="61" cy="30" r="7" fill="#0b1322" stroke="#dbe8f5" strokeWidth="3" />
  </svg>
}

function ScoreGraph({ teams }) {
  const maxSeconds = Math.max(60, Math.ceil(Math.max(0, ...teams.map((team) => team.points.at(-1).seconds)) / 60) * 60)
  const maxScore = Math.max(4, ...teams.map((team) => team.target), ...teams.map((team) => team.score))
  const x = (seconds) => 64 + seconds / maxSeconds * 800
  const y = (score) => 270 - score / maxScore * 230
  return (
    <div className="race-graph">
      <svg viewBox="0 0 900 330" role="img" aria-label="All teams: shipped parcel scores over time since each run started">
        {Array.from({ length: 5 }, (_, index) => {
          const value = index / 4
          return <g key={index}>
            <line x1="64" x2="864" y1={y(value * maxScore)} y2={y(value * maxScore)} className="race-grid" />
            <text x="52" y={y(value * maxScore) + 4} textAnchor="end">{Number((value * maxScore).toFixed(1))}</text>
            <text x={x(value * maxSeconds)} y="292" textAnchor="middle">{duration(value * maxSeconds)}</text>
          </g>
        })}
        <text x="464" y="320" textAnchor="middle">Time since each run started (m:ss)</text>
        <text x="18" y="155" textAnchor="middle" transform="rotate(-90 18 155)">Parcels shipped</text>
        {teams.map((team) => <g key={team.code} style={{ color: team.color }}>
          <path
            data-testid={`race-graph-${team.code}`}
            d={team.points.map((point, index) => index ? `H${x(point.seconds)}V${y(point.score)}` : `M${x(point.seconds)} ${y(point.score)}`).join(' ')}
            fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"
          />
          <circle cx={x(team.points.at(-1).seconds)} cy={y(team.score)} r="5" fill="currentColor">
            <title>{team.name} ({team.code}): {team.score} parcels shipped</title>
          </circle>
        </g>)}
      </svg>
    </div>
  )
}

export default function LiveRace({ teams, updatedAt, stale }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  // Freeze the graph at the last successful snapshot when the connection is stale.
  const entries = rankRaceTeams(teams, stale ? updatedAt : now)
  const leaders = entries.filter((team) => team.rank === 1 && team.progress > 0)
  const total = entries.reduce((sum, team) => sum + team.score, 0)
  return <>
    <section className="race-summary" aria-label="Live race summary">
      <div><span className={`race-live ${stale ? 'race-stale' : ''}`}>{stale ? 'Updates interrupted' : 'Live / refreshes every second'}</span>
        <p>Last update: {new Date(updatedAt).toLocaleTimeString()}</p></div>
      <div><span className="race-label">Parcels shipped</span><strong>{total}</strong></div>
      <div><span className="race-label">{leaders.length > 1 ? 'Joint leaders' : 'Out in front'}</span>
        <strong>{leaders.length ? leaders.map((team) => team.name).join(' / ') : 'Waiting for the first move'}</strong></div>
    </section>
    <section className="race-panel" aria-labelledby="race-track-title">
      <div className="race-section-title"><h2 id="race-track-title">The race to delivery</h2><span>{entries.length} teams on the grid</span></div>
      <p className="race-caption">Ranked by relay progress: shipped parcels + currently loaded parcels, as a share of the run's workload. Ties share a rank.</p>
      <div className="race-scale" aria-hidden="true">{[0, 25, 50, 75, 100].map((value) => <span key={value}>{value}%</span>)}</div>
      {!entries.length ? <p className="race-empty">No teams on the grid yet. Create a team to join the race.</p> : null}
      {entries.map((team) => (
        <article className={`race-lane ${team.rank === 1 && team.progress > 0 ? 'race-leading' : ''}`} key={team.code} style={{ '--team-color': team.color }} data-testid={`race-team-${team.code}`}>
          <div className="race-team-heading">
            <span className="race-rank">#{team.rank}</span>
            <div className="race-team-name"><h3>{team.name || team.code}</h3><span>{team.code} / {team.status}{team.game ? ` / Run ${team.game.gameNumber ?? 1} / ${duration(team.elapsed)}` : ''}</span></div>
            <div className="race-score"><strong key={`${team.game?.startedAt}-${team.score}`} data-testid={`race-score-${team.code}`}>{team.score}</strong><span>parcels shipped</span></div>
          </div>
          <div className="race-track" role="progressbar" aria-label={`${team.name || team.code} relay progress`} aria-valuenow={Math.round(team.progress)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${Math.round(team.progress)} percent; ${team.score} shipped, ${team.loaded} loaded, ${team.target} target`}>
            <div className="race-distance" style={{ width: `${team.progress}%` }} />
            <div className="race-car-position" style={{ left: `${team.progress}%` }}><RaceCar /></div>
            <span className="race-finish" aria-hidden="true" />
          </div>
          <div className="race-lane-footer"><span>{team.loaded} loaded now / {team.target} parcel handoffs to finish</span><strong>{Math.round(team.progress)}%</strong></div>
        </article>
      ))}
    </section>
    <section className="race-panel" aria-labelledby="race-graph-title">
      <div className="race-section-title"><h2 id="race-graph-title">Score timeline</h2><span>All teams / current run</span></div>
      <p className="race-caption">Each shipment adds to the score, including relay handoffs. Teams start at 0:00 for comparison; restarting or cancelling clears that team's current run.</p>
      {entries.length ? <><ScoreGraph teams={entries} />
        <div className="race-legend">{entries.map((team) => <span key={team.code}><i style={{ background: team.color }} />{team.name || team.code} ({team.code})</span>)}</div>
      </> : <p className="race-empty">Shipment timelines will appear here when teams join.</p>}
    </section>
  </>
}
