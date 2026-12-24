import { useId } from 'react'
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form'
import { Switch } from '@/components/ui/switch'

export function SwitchField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
}: {
  control: Control<T>
  name: FieldPath<T>
  label: string
  hint?: string
}) {
  const id = useId()
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="flex min-h-11 items-center justify-between gap-4">
          <label htmlFor={id} className="flex-1 cursor-pointer py-1">
            <span className="block text-sm font-semibold">{label}</span>
            {hint && (
              <span id={`${id}-nota`} className="block text-sm text-muted-foreground">
                {hint}
              </span>
            )}
          </label>
          <Switch
            id={id}
            ref={field.ref}
            aria-describedby={hint && `${id}-nota`}
            checked={field.value}
            onCheckedChange={field.onChange}
            onBlur={field.onBlur}
          />
        </div>
      )}
    />
  )
}
