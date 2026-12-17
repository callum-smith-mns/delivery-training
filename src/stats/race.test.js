import { describe, expect, it } from 'vitest'
import { raceTeam, rankRaceTeams } from './race'

const start = '2026-07-15T12:00:00Z'
const now = new Date('2026-07-15T12:00:30Z').getTime()
const event = (seconds, parcelsShipped = 4) => ({
  playedAt: new Date(new Date(start).getTime() + seconds * 1000).toISOString(),
  elapsedSeconds: seconds,
  parcelsShipped,
})
const team = {
  code: 'ALPHA',
  name: 'Alpha',
  status: 'active',
  game: {
    startedAt: start,
    playerOrder: ['one', 'two'],
    scoreEvents: [event(10)],
    lines: [{
      status: 'loading',
      carriages: [{ requiredParcels: 4, loadedParcelIds: ['parcel-1', 'parcel-2'] }],
    }],
  },
}

describe('live race scoring', () => {
  it('counts relay shipments and current loads against every player turn', () => {
    const result = raceTeam(team, now)
    expect(result).toMatchObject({ score: 4, loaded: 2, target: 8, progress: 75, elapsed: 30 })
    expect(result.points).toEqual([{ seconds: 0, score: 0 }, { seconds: 10, score: 4 }, { seconds: 30, score: 4 }])
  })

  it('does not count the final departed carriage load twice and freezes completed time', () => {
    const result = raceTeam({
      ...team,
      status: 'completed',
      game: {
        ...team.game,
        completedAt: '2026-07-15T12:00:20Z',
        scoreEvents: [event(20), event(10)],
        lines: [{ status: 'departed', carriages: [{ requiredParcels: 4, loadedParcelIds: ['a', 'b', 'c', 'd'] }] }],
      },
    }, now)
    expect(result).toMatchObject({ score: 8, loaded: 0, progress: 100, elapsed: 20 })
    expect(result.points.map((point) => point.seconds)).toEqual([0, 10, 20, 20])
  })

  it('ignores archived games after cancellation or restart and includes lobby teams', () => {
    expect(raceTeam({ ...team, game: null, status: 'lobby', games: [team.game] }, now)).toMatchObject({ score: 0, loaded: 0, target: 0, progress: 0 })
    expect(raceTeam({ ...team, game: { ...team.game, scoreEvents: [], lines: [] }, games: [team.game] }, now).score).toBe(0)
  })

  it('ranks by normalized progress with shared ranks while keeping lane order stable', () => {
    const beta = { ...team, code: 'BETA', name: 'Beta' }
    const zero = { code: 'ZERO', name: 'Zero', status: 'lobby', game: null }
    const entries = rankRaceTeams([zero, beta, team], now)
    expect(entries.map(({ code, rank }) => [code, rank])).toEqual([['ALPHA', 1], ['BETA', 1], ['ZERO', 3]])
    expect(rankRaceTeams([team, { ...beta, game: null }], now).map(({ code }) => code)).toEqual(['ALPHA', 'BETA'])
  })
})
