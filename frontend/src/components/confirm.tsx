import { useState, type ReactNode } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

type Options = { title: string; description?: ReactNode; confirmLabel?: string; onConfirm: () => Promise<unknown> }

/**
 * `const [confirm, dialog] = useConfirm()`: renderize `dialog` e chame `confirm({...})`.
 * O diálogo só fecha se a ação der certo; o aviso de erro vem do cache de mutações.
 */
export function useConfirm() {
  const [options, setOptions] = useState<Options | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const confirm = (value: Options) => {
    setOptions(value)
    setOpen(true)
  }
  const run = async () => {
    setBusy(true)
    try {
      await options?.onConfirm()
      setOpen(false)
    } catch {
      /* já avisado por toast */
    } finally {
      setBusy(false)
    }
  }
  const dialog = (
    <AlertDialog open={open} onOpenChange={(value) => !busy && setOpen(value)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{options?.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {options?.description ?? 'Esta ação não pode ser desfeita.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
          <Button variant="destructive" disabled={busy} onClick={run}>
            {options?.confirmLabel ?? 'Excluir'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
  return [confirm, dialog] as const
}
