import { useState, useEffect } from 'react'

type Theme = 'dark' | 'light'

/** Light unless this browser has an explicit dark choice. Older visits stored dark automatically. */
function storedTheme(): Theme {
  try {
    if (localStorage.getItem('theme-explicit') === '1' && localStorage.getItem('theme') === 'dark') return 'dark'
  } catch { /* ignore */ }
  return 'light'
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(storedTheme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem('theme', theme)
      localStorage.setItem('theme-explicit', '1')
    } catch { /* ignore */ }
  }, [theme])

  const toggleTheme = () => setThemeState(t => (t === 'dark' ? 'light' : 'dark'))

  return { theme, toggleTheme }
}
