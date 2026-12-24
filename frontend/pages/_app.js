import '../styles/globals.css'
import { useEffect, useState } from 'react'

// ensure theme is applied as early as possible
if (typeof window !== 'undefined') {
  try {
    const t = localStorage.getItem('theme') || 'dark'
    document.documentElement.setAttribute('data-theme', t)
  } catch (e) {}
}

export default function App({ Component, pageProps }) {
  const [theme, setTheme] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('theme') || 'dark' : 'dark'))

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try { localStorage.setItem('theme', theme) } catch (e) {}
  }, [theme])

  return <Component {...pageProps} theme={theme} setTheme={setTheme} />
}
