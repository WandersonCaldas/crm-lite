import { cn } from '@/lib/utils'

/** Nome da ficha em letra de cartaz; nomes muito longos perdem corpo, não texto. */
export function RecordTitle({ children }: { children: string }) {
  return (
    <span
      className={cn(
        'block max-w-5xl break-words',
        children.length > 45
          ? 'text-3xl sm:text-4xl'
          : children.length > 24
            ? 'text-4xl sm:text-5xl lg:text-[3.25rem]'
            : 'text-[2.625rem] sm:text-5xl lg:text-[4rem]',
      )}
    >
      {children}
    </span>
  )
}
