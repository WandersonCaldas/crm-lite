import { useEffect } from 'react'
import { toast } from 'sonner'
import { useRegisterSW } from 'virtual:pwa-register/react'

const checkInterval = 60 * 60_000

/** Avisa quando há versão nova, sem recarregar por conta própria no meio de um formulário. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    // Quem deixa o CRM aberto o dia todo também precisa saber da versão nova.
    onRegisteredSW: (_url, registration) => {
      if (registration) setInterval(() => registration.update().catch(() => undefined), checkInterval)
    },
  })

  useEffect(() => {
    if (!needRefresh) return
    toast('Há uma versão nova do CRM Lite.', {
      id: 'update',
      duration: Infinity,
      action: { label: 'Atualizar', onClick: () => updateServiceWorker(true) },
    })
  }, [needRefresh, updateServiceWorker])
  return null
}
