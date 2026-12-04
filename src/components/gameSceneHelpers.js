const EDGE_SCROLL_THRESHOLD = 80
const MAX_EDGE_SCROLL_SPEED = 18

export function getTeamUrl(teamCode) {
  const url = new URL(window.location.href)
  url.searchParams.set('team', teamCode)
  return url.href
}

export function getEdgeScrollDelta(pointerY, viewportHeight) {
  if (pointerY <= EDGE_SCROLL_THRESHOLD) {
    return -Math.min(
      MAX_EDGE_SCROLL_SPEED,
      Math.max(1, EDGE_SCROLL_THRESHOLD - pointerY),
    )
  }

  if (pointerY >= viewportHeight - EDGE_SCROLL_THRESHOLD) {
    return Math.min(
      MAX_EDGE_SCROLL_SPEED,
      Math.max(1, pointerY - (viewportHeight - EDGE_SCROLL_THRESHOLD)),
    )
  }

  return 0
}

// Scroll a line's carriages horizontally when the pointer nears its left/right
// edge, so a parcel can be dragged onto carriages that sit off-screen.
export function getHorizontalEdgeScrollDelta(pointerX, rectLeft, rectRight) {
  const fromLeft = pointerX - rectLeft
  const fromRight = rectRight - pointerX

  if (fromLeft <= EDGE_SCROLL_THRESHOLD) {
    return -Math.min(
      MAX_EDGE_SCROLL_SPEED,
      Math.max(1, EDGE_SCROLL_THRESHOLD - fromLeft),
    )
  }

  if (fromRight <= EDGE_SCROLL_THRESHOLD) {
    return Math.min(
      MAX_EDGE_SCROLL_SPEED,
      Math.max(1, EDGE_SCROLL_THRESHOLD - fromRight),
    )
  }

  return 0
}
