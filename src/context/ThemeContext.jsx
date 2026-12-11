import { createContext, useContext, useEffect, useState } from 'react'
import { applyTheme, readTheme, themeKey } from '../utils/theme'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(readTheme)
  useEffect(() => { applyTheme(theme) }, [theme])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(themeKey, next)
    setTheme(next)
  }

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'
  return <button type="button" role="switch" className="theme-switch" aria-checked={dark} aria-label="Dark mode" onClick={toggleTheme}>
    <span>Light</span>
    <span className="track" aria-hidden="true"><span /></span>
    <span>Dark</span>
  </button>
}
