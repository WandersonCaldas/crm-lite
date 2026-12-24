import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronsUpDown, X } from 'lucide-react'
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
  type RegisterOptions,
  type UseFormSetError,
} from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { api, ApiError } from '@/lib/api'
import { document as formatDocument, phone as formatPhone } from '@/lib/format'
import { useDebounced } from '@/lib/hooks'
import { useUserOptions } from '@/lib/query'
import type { Ref } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Rótulo, controle, dica e erro ligados por id e aria. */
export function Field({
  label,
  error,
  hint,
  required,
  className,
  children,
}: {
  label: string
  error?: string
  hint?: ReactNode
  required?: boolean
  className?: string
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}) {
  const id = useId()
  const note = `${id}-nota`
  return (
    <div className={cn('grid content-start gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {!required && <span className="font-normal text-muted-foreground"> (opcional)</span>}
      </label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': error || hint ? note : undefined })}
      {error ? (
        <p id={note} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={note} className="text-sm text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

type Base<T extends FieldValues> = {
  control: Control<T>
  name: FieldPath<T>
  label: string
  hint?: ReactNode
  required?: boolean
  rules?: RegisterOptions<T, FieldPath<T>>
  className?: string
}
const withRequired = <T extends FieldValues>({ required, rules }: Base<T>) =>
  ({ ...(required && { required: 'Preencha este campo.' }), ...rules }) as Omit<
    RegisterOptions<T, FieldPath<T>>,
    'valueAsNumber' | 'valueAsDate' | 'setValueAs' | 'disabled'
  >

type Mask = 'phone' | 'Company' | 'Person'
const applyMask = (value: string, mask?: Mask) =>
  mask === 'phone' ? formatPhone(value) : mask ? formatDocument(value, mask) : value

/** Campo de texto. Também atende data (`type="date"`) e data e hora (`type="datetime-local"`). */
export function TextField<T extends FieldValues>(
  props: Base<T> & {
    mask?: Mask
  } & Pick<
      ComponentProps<'input'>,
      'type' | 'placeholder' | 'autoComplete' | 'inputMode' | 'maxLength' | 'autoFocus' | 'min' | 'max'
    >,
) {
  const { control, name, label, hint, required, className, mask, rules: _rules, ...input } = props
  return (
    <Controller
      control={control}
      name={name}
      rules={withRequired(props)}
      render={({ field, fieldState }) => (
        <Field {...{ label, hint, required, className }} error={fieldState.error?.message}>
          {(aria) => (
            <Input
              {...aria}
              {...input}
              {...field}
              value={applyMask(field.value ?? '', mask)}
              onChange={(event) => field.onChange(applyMask(event.target.value, mask))}
            />
          )}
        </Field>
      )}
    />
  )
}

export function TextareaField<T extends FieldValues>(
  props: Base<T> & Pick<ComponentProps<'textarea'>, 'placeholder' | 'rows' | 'maxLength' | 'autoFocus'>,
) {
  const { control, name, label, hint, required, className, rules: _rules, ...input } = props
  return (
    <Controller
      control={control}
      name={name}
      rules={withRequired(props)}
      render={({ field, fieldState }) => (
        <Field {...{ label, hint, required, className }} error={fieldState.error?.message}>
          {(aria) => <Textarea {...aria} {...input} {...field} value={field.value ?? ''} />}
        </Field>
      )}
    />
  )
}

/** Valor em reais: digita-se da direita para a esquerda, como em maquininha. O form guarda `number | null`. */
export function MoneyField<T extends FieldValues>(props: Base<T>) {
  const { control, name, label, hint, required, className } = props
  return (
    <Controller
      control={control}
      name={name}
      rules={withRequired(props)}
      render={({ field, fieldState }) => (
        <Field {...{ label, hint, required, className }} error={fieldState.error?.message}>
          {(aria) => (
            <div className="relative">
              <span
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground"
              >
                R$
              </span>
              <Input
                {...aria}
                ref={field.ref}
                name={field.name}
                onBlur={field.onBlur}
                inputMode="numeric"
                autoComplete="off"
                placeholder="0,00"
                className="tabular pl-10"
                value={
                  typeof field.value === 'number'
                    ? (field.value as number).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                    : ''
                }
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '').slice(0, 13)
                  field.onChange(digits ? Number(digits) / 100 : null)
                }}
              />
            </div>
          )}
        </Field>
      )}
    />
  )
}

export function SelectField<T extends FieldValues>(
  props: Base<T> & { options: { value: string; label: ReactNode }[]; placeholder?: string },
) {
  const { control, name, label, hint, required, className, options, placeholder = 'Selecione' } = props
  return (
    <Controller
      control={control}
      name={name}
      rules={withRequired(props)}
      render={({ field, fieldState }) => (
        <Field {...{ label, hint, required, className }} error={fieldState.error?.message}>
          {(aria) => (
            <Select
              value={field.value ?? ''}
              onValueChange={(value) => field.onChange(value === '__none' ? null : value)}
            >
              <SelectTrigger {...aria} ref={field.ref} onBlur={field.onBlur} className="w-full">
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
              <SelectContent>
                {!required && field.value && <SelectItem value="__none">Nenhum</SelectItem>}
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
      )}
    />
  )
}

/** Responsável pelo registro, entre os usuários ativos. */
export function OwnerField<T extends FieldValues>(props: Omit<Base<T>, 'label'> & { label?: string }) {
  const { data = [] } = useUserOptions()
  return (
    <SelectField
      {...props}
      label={props.label ?? 'Responsável'}
      required
      options={data.map((user) => ({ value: user.id, label: user.name }))}
    />
  )
}

/** Escolha de cliente com busca no servidor. O form guarda `Ref | null`; envie `valor?.id ?? null`. */
export function CustomerField<T extends FieldValues>(props: Omit<Base<T>, 'label'> & { label?: string }) {
  const { control, name, hint, required, className, label = 'Cliente' } = props
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const term = useDebounced(search)
  const { data = [], isFetching } = useQuery({
    queryKey: ['customers', 'options', term],
    queryFn: () => api.get<Ref[]>('/customers/options', { search: term }),
    enabled: open,
  })
  return (
    <Controller
      control={control}
      name={name}
      rules={withRequired({ ...props, label })}
      render={({ field, fieldState }) => {
        const value = field.value as Ref | null
        return (
          <Field {...{ label, hint, required, className }} error={fieldState.error?.message}>
            {(aria) => (
              <div className="relative">
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      {...aria}
                      ref={field.ref}
                      type="button"
                      variant="outline"
                      role="combobox"
                      aria-expanded={open}
                      className="w-full justify-between border-input bg-transparent font-normal"
                    >
                      <span className={cn('truncate', !value && 'text-muted-foreground')}>
                        {value?.name ?? 'Buscar cliente'}
                      </span>
                      {(!value || required) && <ChevronsUpDown className="opacity-50" />}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder="Nome, documento ou telefone"
                        value={search}
                        onValueChange={setSearch}
                      />
                      <CommandList>
                        <CommandEmpty>{isFetching ? 'Buscando...' : 'Nenhum cliente encontrado.'}</CommandEmpty>
                        {data.map((option) => (
                          <CommandItem
                            key={option.id}
                            value={option.id}
                            onSelect={() => {
                              field.onChange(option)
                              setOpen(false)
                            }}
                          >
                            <span className="truncate">{option.name}</span>
                            {value?.id === option.id && <Check className="ml-auto" />}
                          </CommandItem>
                        ))}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {value && !required && (
                  <button
                    type="button"
                    aria-label="Remover cliente"
                    onClick={() => field.onChange(null)}
                    className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
            )}
          </Field>
        )
      }}
    />
  )
}

/** Leva os erros de validação da API para os campos do formulário e devolve o que sobrar. */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  known: readonly string[],
): string | null {
  if (!(error instanceof ApiError)) return 'Algo deu errado. Tente de novo em instantes.'
  const rest: string[] = []
  for (const [key, messages] of Object.entries(error.fields)) {
    if (known.includes(key)) setError(key as FieldPath<T>, { message: messages[0] }, { shouldFocus: true })
    else rest.push(...messages)
  }
  if (Object.keys(error.fields).length === 0) return error.message
  return rest.length ? rest.join(' ') : null
}

/** Painel lateral (tela cheia no celular) com o formulário e o rodapé sempre visível. */
export function FormSheet({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  submitLabel = 'Salvar',
  busy,
  error,
  footer,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  onSubmit: (event: React.FormEvent) => void
  submitLabel?: string
  busy?: boolean
  error?: string | null
  /** Ação extra à esquerda do rodapé, como "Excluir". */
  footer?: ReactNode
  children: ReactNode
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-lg" {...(!description && { 'aria-describedby': undefined })}>
        <SheetHeader className="border-b px-5 py-4 pr-12">
          <SheetTitle className="poster text-2xl font-extrabold">{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.stopPropagation()
            onSubmit(event)
          }}
        >
          <div className="grid flex-1 content-start gap-4 overflow-y-auto px-5 py-5 sm:grid-cols-2 [&>*]:sm:col-span-2 [&>.half]:sm:col-span-1">
            {children}
            {error && (
              <p role="alert" className="rounded-md border border-danger px-3 py-2 text-sm font-medium text-danger">
                {error}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 border-t px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {footer}
            <Button type="button" variant="ghost" className="ml-auto" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Salvando...' : submitLabel}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}

/** Filtro compacto para barras de listagem. `value` vazio significa "todos". */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  all = 'Todos',
  className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: ReactNode }[]
  all?: string
  className?: string
}) {
  return (
    <Select value={value || '__all'} onValueChange={(next) => onChange(next === '__all' ? '' : next)}>
      <SelectTrigger aria-label={label} className={cn('bg-card', className)}>
        <span className="text-muted-foreground">{label}:</span> <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__all">{all}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function OwnerFilter({
  value,
  onChange,
  className,
}: {
  value: string
  onChange: (value: string) => void
  className?: string
}) {
  const { data = [] } = useUserOptions()
  if (data.length < 2) return null
  return (
    <FilterSelect
      label="Responsável"
      value={value}
      onChange={onChange}
      className={className}
      options={data.map((user) => ({ value: user.id, label: user.name }))}
    />
  )
}
