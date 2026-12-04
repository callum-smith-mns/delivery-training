// eslint-disable-next-line no-unused-vars
import React, { useEffect, useState } from 'react'
import { ChristmasThemeContext } from '../theme'
import './SeasonalTheme.css'

function SeasonalTheme({ children }) {
  const [isChristmas, setIsChristmas] = useState(() => new Date().getMonth() === 11)

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setIsChristmas(new Date().getMonth() === 11)
    }, 60_000)
    return () => window.clearInterval(intervalId)
  }, [])

  return (
    <ChristmasThemeContext.Provider value={isChristmas}>
      <div className={`seasonal-site${isChristmas ? ' christmas-theme' : ''}`}>
        {children}
        {isChristmas ? (
          <div className="snowfall" aria-hidden="true">
            {Array.from({ length: 36 }, (_, index) => (
              <span
                className="snowflake"
                key={index}
                style={{
                  '--left': `${(index * 37) % 100}%`,
                  '--delay': `${-(index % 13)}s`,
                  '--duration': `${10 + (index % 9)}s`,
                  '--size': `${3 + (index % 4) * 2}px`,
                  '--drift': `${((index % 5) - 2) * 24}px`,
                }}
              />
            ))}
          </div>
        ) : null}
      </div>
    </ChristmasThemeContext.Provider>
  )
}

export default SeasonalTheme
