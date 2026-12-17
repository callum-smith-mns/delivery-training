import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getAdminOverview } from '../api/client'
import LiveStatsPage from './LiveStatsPage'

vi.mock('../api/client', () => ({ getAdminOverview: vi.fn(), cancelTeam: vi.fn() }))

function overview(score = 0, loaded = 0) {
  return {
    teams: [{
      code: 'ALPHA',
      name: 'Alpha',
      status: 'active',
      game: {
        startedAt: '2026-07-15T12:00:00Z',
        playerOrder: ['one', 'two'],
        scoreEvents: score ? [{ parcelsShipped: score, elapsedSeconds: 10, playedAt: '2026-07-15T12:00:10Z' }] : [],
        lines: [{ status: 'loading', carriages: [{ requiredParcels: 4, loadedParcelIds: Array.from({ length: loaded }, (_, index) => `parcel-${index}`) }] }],
      },
    }],
  }
}

async function unlock() {
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'TheConductorIsHere' } })
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Enter' })))
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.resetAllMocks()
})

describe('live race page', () => {
  it('gates data, refreshes loads and scores, retains stale data on failure, and recovers', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-07-15T12:00:20Z'))
    getAdminOverview.mockResolvedValue(overview())
    render(<LiveStatsPage race />)
    expect(getAdminOverview).not.toHaveBeenCalled()
    expect(screen.getByRole('link', { name: 'Live race' })).toHaveAttribute('aria-current', 'page')
    await unlock()
    expect(screen.getByTestId('race-score-ALPHA')).toHaveTextContent('0')
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')

    getAdminOverview.mockResolvedValue(overview(0, 2))
    await act(async () => vi.advanceTimersByTimeAsync(1000))
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25')
    const initialGraph = screen.getByTestId('race-graph-ALPHA').getAttribute('d')

    getAdminOverview.mockResolvedValue(overview(4, 0))
    await act(async () => vi.advanceTimersByTimeAsync(1000))
    expect(screen.getByTestId('race-score-ALPHA')).toHaveTextContent('4')
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
    expect(screen.getByTestId('race-graph-ALPHA').getAttribute('d')).not.toBe(initialGraph)

    getAdminOverview.mockRejectedValue(new Error('Connection lost'))
    await act(async () => vi.advanceTimersByTimeAsync(1000))
    expect(screen.getByText('Connection lost')).toBeInTheDocument()
    expect(screen.getByText('Updates interrupted')).toBeInTheDocument()
    expect(screen.getByTestId('race-score-ALPHA')).toHaveTextContent('4')
    const staleGraph = screen.getByTestId('race-graph-ALPHA').getAttribute('d')
    await act(async () => vi.advanceTimersByTimeAsync(2000))
    expect(screen.getByTestId('race-graph-ALPHA')).toHaveAttribute('d', staleGraph)

    getAdminOverview.mockResolvedValue(overview())
    await act(async () => vi.advanceTimersByTimeAsync(1000))
    expect(screen.queryByText('Connection lost')).not.toBeInTheDocument()
    expect(screen.getByTestId('race-score-ALPHA')).toHaveTextContent('0')
    cleanup()
    const calls = getAdminOverview.mock.calls.length
    await act(async () => vi.advanceTimersByTimeAsync(5000))
    expect(getAdminOverview).toHaveBeenCalledTimes(calls)
  })

  it('shows an empty grid and does not overlap slow requests', async () => {
    vi.useFakeTimers()
    let resolveRequest
    getAdminOverview.mockReturnValue(new Promise((resolve) => { resolveRequest = resolve }))
    render(<LiveStatsPage race />)
    await unlock()
    await act(async () => vi.advanceTimersByTimeAsync(5000))
    expect(getAdminOverview).toHaveBeenCalledTimes(1)
    await act(async () => resolveRequest({ teams: [] }))
    expect(screen.getByText(/No teams on the grid yet/)).toBeInTheDocument()
  })
})
