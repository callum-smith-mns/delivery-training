import { createContext, useContext } from 'react'

export const ChristmasThemeContext = createContext(false)

export function useChristmasTheme() {
  return useContext(ChristmasThemeContext)
}
