import { useEffect, useState, useSyncExternalStore } from 'react'

/** Largura em que a grade da semana cabe sem espremer os dias. */
const desktop = '(min-width: 768px)'

export function useIsDesktop() {
  return useSyncExternalStore(
    (onChange) => {
      const media = matchMedia(desktop)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    () => matchMedia(desktop).matches,
  )
}

/** Hora atual, renovada a cada minuto. */
export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])
  return now
}
