// eslint-disable-next-line no-unused-vars
import React from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SeasonalTheme from './SeasonalTheme'
import { useChristmasTheme } from '../theme'

function ThemeContent() {
  const isChristmas = useChristmasTheme()
  return <p>{isChristmas ? 'Christmas' : 'Standard'}</p>
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('SeasonalTheme', () => {
  it.each(Array.from({ length: 12 }, (_, month) => month))(
    'enables Christmas only in December (month index %s)',
    (month) => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2026, month, 15, 12))
      const { container } = render(
        <SeasonalTheme><ThemeContent /></SeasonalTheme>,
      )

      expect(screen.getByText(month === 11 ? 'Christmas' : 'Standard')).toBeInTheDocument()
      expect(container.querySelector('.christmas-theme') !== null).toBe(month === 11)
      expect(container.querySelector('.snowfall') !== null).toBe(month === 11)
      if (month === 11) {
        expect(container.querySelector('.snowfall')).toHaveAttribute('aria-hidden', 'true')
      }
    },
  )

  it.each([
    [new Date(2026, 10, 30, 23, 59, 30), 'Standard', 'Christmas'],
    [new Date(2026, 11, 31, 23, 59, 30), 'Christmas', 'Standard'],
  ])('updates the theme across a month boundary starting at %s', (date, before, after) => {
    vi.useFakeTimers()
    vi.setSystemTime(date)
    const { container } = render(
      <SeasonalTheme><ThemeContent /></SeasonalTheme>,
    )
    expect(screen.getByText(before)).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(60_000))

    expect(screen.getByText(after)).toBeInTheDocument()
    expect(container.querySelector('.snowfall') !== null).toBe(after === 'Christmas')
  })
})
