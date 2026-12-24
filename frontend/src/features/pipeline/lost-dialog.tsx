import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field } from '@/components/form'
import { Input } from '@/components/ui/input'

const suggestions = ['Preço', 'Prazo', 'Concorrente', 'Sem retorno', 'Desistiu']

/** Pergunta o motivo antes de marcar como perdida. Renderize só quando houver o que perguntar. */
export function LostDialog({
  title,
  onConfirm,
  onCancel,
}: {
  title: string
  onConfirm: (reason: string) => void
  onCancel: () => void
}) {
  const [reason, setReason] = useState('')
  const [missing, setMissing] = useState(false)
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (reason.trim()) onConfirm(reason.trim())
            else setMissing(true)
          }}
        >
          <DialogHeader>
            <DialogTitle className="poster text-3xl">Por que foi perdida?</DialogTitle>
            <DialogDescription className="break-words">{title}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Motivos comuns">
            {suggestions.map((suggestion) => (
              <Button
                key={suggestion}
                type="button"
                variant={reason === suggestion ? 'default' : 'outline'}
                aria-pressed={reason === suggestion}
                onClick={() => setReason(suggestion)}
              >
                {suggestion}
              </Button>
            ))}
          </div>
          <Field
            label="Motivo"
            required
            error={missing && !reason.trim() ? 'Escolha ou escreva o motivo.' : undefined}
          >
            {(aria) => (
              <Input
                {...aria}
                value={reason}
                maxLength={300}
                placeholder="Escolha acima ou escreva"
                onChange={(event) => setReason(event.target.value)}
              />
            )}
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit">Marcar como perdida</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
