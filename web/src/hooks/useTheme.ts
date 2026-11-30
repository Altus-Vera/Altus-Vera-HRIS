import { useState, useEffect } from 'react'

type Theme = 'dark' | 'light'

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      return (localStorage.getItem('theme') as Theme) ?? 'dark'
    } catch {
      return 'dark'
    }
  })

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    try { localStorage.setItem('theme', theme) } catch { /* ignore */ }
  }, [theme])

  // Apply saved theme on first mount before paint
  useEffect(() => {
    const saved = (() => { try { return localStorage.getItem('theme') } catch { return null } })()
    if (saved === 'light') {
      document.documentElement.classList.remove('dark')
      setThemeState('light')
    } else {
      document.documentElement.classList.add('dark')
    }
  }, [])

  const toggleTheme = () => setThemeState(t => (t === 'dark' ? 'light' : 'dark'))

  return { theme, toggleTheme }
}
