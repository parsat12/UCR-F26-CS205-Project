export const themeKey = 'wellnessTheme'

export function preferredTheme(stored, systemDark) {
  if (stored === 'light' || stored === 'dark') return stored
  return systemDark ? 'dark' : 'light'
}

export function readTheme() {
  try {
    return preferredTheme(localStorage.getItem(themeKey), matchMedia('(prefers-color-scheme: dark)').matches)
  } catch {
    return 'light'
  }
}

export function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.documentElement.style.colorScheme = theme
}

export function chartPalette(theme) {
  const dark = theme === 'dark'
  return {
    grid: dark ? '#334155' : '#ccc',
    text: dark ? '#cbd5e1' : '#666',
    tooltip: {
      backgroundColor: dark ? '#0f172a' : '#fff',
      border: `1px solid ${dark ? '#334155' : '#ccc'}`,
      color: dark ? '#e2e8f0' : '#333',
    },
  }
}
