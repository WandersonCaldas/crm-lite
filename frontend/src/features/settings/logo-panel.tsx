import { useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ImageUp } from 'lucide-react'
import { toast } from 'sonner'
import { CompanyLogo } from '@/components/logo'
import { Panel } from '@/components/page'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { useSetup } from '@/lib/query'
import { resizeLogo } from './resize-logo'

export function LogoPanel() {
  const version = useSetup().data?.logoVersion
  const input = useRef<HTMLInputElement>(null)
  const upload = useMutation({
    mutationFn: async (file: File) => api.put('/company/logo', await resizeLogo(file)),
    onSuccess: () => toast.success('Logo salva.'),
  })
  const remove = useMutation({
    mutationFn: () => api.delete('/company/logo'),
    onSuccess: () => toast.success('Logo removida.'),
  })
  const busy = upload.isPending || remove.isPending

  return (
    <Panel title="Logo">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex h-28 shrink-0 items-center justify-center rounded-md bg-brand px-6 sm:w-64">
          {version ? (
            <CompanyLogo src={`/api/company/logo/${version}`} className="h-20 max-w-52 p-2" />
          ) : (
            <span className="text-sm text-brand-foreground">Nenhuma logo enviada</span>
          )}
        </div>
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">
            Aparece no topo do CRM e na tela de entrada. Use uma imagem PNG, JPG ou WebP, de preferência na horizontal.
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              ref={input}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label="Arquivo da logo"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) upload.mutate(file)
              }}
            />
            <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
              <ImageUp /> {upload.isPending ? 'Enviando...' : version ? 'Trocar logo' : 'Enviar logo'}
            </Button>
            {version && (
              <Button variant="ghost" disabled={busy} onClick={() => remove.mutate()}>
                Remover
              </Button>
            )}
          </div>
        </div>
      </div>
    </Panel>
  )
}
