import React, { useRef } from 'react'
import { useChristmasTheme } from '../theme'

function Locomotive({ canShip, onShip, lineId, isCurrentPlayer }) {
  // @dnd-kit suppresses the `click` event for 50ms after a drag ends (it adds a
  // capture-phase document click listener that stops propagation). If the user
  // clicks "Play" immediately after dropping the final parcel, that click is
  // swallowed and nothing happens. `pointerup` is not suppressed, so we ship on
  // pointer release as well as click, deduping so a single interaction only
  // ships once. Keeping onClick preserves keyboard (Enter/Space) activation.
  const lastShipAtRef = useRef(0)
  const isChristmas = useChristmasTheme()

  const triggerShip = () => {
    const now = Date.now()
    if (now - lastShipAtRef.current < 400) {
      return
    }
    lastShipAtRef.current = now
    onShip()
  }

  return (
    <div className="locomotive-wrapper">
      <div className={`locomotive${isChristmas ? ' sleigh' : ''}`} aria-label={`${isChristmas ? 'Sleigh' : 'Locomotive'} ${lineId}`}>
        {isChristmas ? (
          <svg className="sleigh-art" viewBox="0 0 120 90" aria-hidden="true">
            <path d="M25 42 Q12 20 32 8 Q48 4 57 25 L65 48Z" fill="#176343" stroke="#e9bd57" strokeWidth="3" />
            <path d="M29 12 L42 15" stroke="#e9bd57" strokeWidth="4" />
            <path d="M62 23 H89 V50 H62Z" fill="#e9bd57" stroke="#781f2a" strokeWidth="3" />
            <path d="M75 23 V50 M62 35 H89" stroke="#b82c3d" strokeWidth="4" />
            <path d="M75 24 C50 9 67 5 75 24 C82 3 100 13 75 24" fill="none" stroke="#e9bd57" strokeWidth="3" />
            <path d="M12 38 Q34 49 67 42 L91 42 Q103 42 105 27 L115 27 Q117 61 91 65 H36 Q17 63 12 38Z" fill="#b82c3d" stroke="#e9bd57" strokeWidth="4" />
            <path d="M36 65 L32 78 M88 65 L92 78 M15 79 H98 Q116 79 116 65" fill="none" stroke="#e9bd57" strokeWidth="5" strokeLinecap="round" />
          </svg>
        ) : (
          <>
            <span className="chimney" aria-hidden="true"></span>
            <span className="wheel"></span>
            <span className="wheel"></span>
          </>
        )}
        {canShip ? (
          <button
            type="button"
            className="ship-button"
            onClick={triggerShip}
            onPointerUp={(event) => {
              if (event.button === 0) {
                triggerShip()
              }
            }}
            data-testid={`ship-${lineId}`}
            disabled={!isCurrentPlayer}
          >
            Play
          </button>
        ) : null}
      </div>
    </div>
  )
}

export default Locomotive
