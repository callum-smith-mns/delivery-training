export function raceTeam(team, now) {
  const game = team.game
  const events = [...(game?.scoreEvents ?? [])].sort((a, b) => new Date(a.playedAt) - new Date(b.playedAt))
  const capacity = (game?.lines ?? []).reduce(
    (sum, line) => sum + line.carriages.reduce((total, carriage) => total + carriage.requiredParcels, 0), 0,
  )
  const target = capacity * (game?.playerOrder?.length ?? 0)
  const loaded = (game?.lines ?? []).filter((line) => line.status === 'loading').reduce(
    (sum, line) => sum + line.carriages.reduce((total, carriage) => total + carriage.loadedParcelIds.length, 0), 0,
  )
  let score = 0
  const points = [{ seconds: 0, score: 0 }]
  for (const event of events) {
    score += event.parcelsShipped
    points.push({
      seconds: Math.max(0, event.elapsedSeconds ?? (new Date(event.playedAt) - new Date(game.startedAt)) / 1000),
      score,
    })
  }
  const elapsed = game ? Math.max(0, (new Date(game.completedAt ?? now) - new Date(game.startedAt)) / 1000) : 0
  points.push({ seconds: Math.max(elapsed, points.at(-1).seconds), score })
  const hue = [...team.code].reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) % 360, 0)
  return {
    ...team,
    score,
    loaded,
    target,
    elapsed,
    points,
    progress: target ? Math.min(100, ((score + loaded) / target) * 100) : 0,
    color: `hsl(${hue} 72% 68%)`,
  }
}

export function rankRaceTeams(teams, now) {
  const entries = teams.map((team) => raceTeam(team, now))
  const ordered = [...entries].sort((a, b) => b.progress - a.progress || a.code.localeCompare(b.code))
  return entries.map((team) => ({
    ...team,
    rank: ordered.findIndex((entry) => entry.progress === team.progress) + 1,
  })).sort((a, b) => a.name.localeCompare(b.name) || a.code.localeCompare(b.code))
}
