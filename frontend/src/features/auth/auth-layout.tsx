import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { BrandLogo, burstPath } from '@/components/logo'
import { useTitle } from '@/lib/hooks'

export function AuthLayout({ title, text, children }: { title: string; text?: ReactNode; children: ReactNode }) {
  useTitle(title)
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-rows-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="relative flex overflow-hidden bg-brand px-5 py-5 text-brand-foreground sm:px-10 lg:flex-col lg:justify-between lg:py-10">
        <Link to="/" className="relative z-10 rounded-sm [&_path:first-child]:fill-[#17181c] [&_path:last-child]:stroke-brand">
          <BrandLogo large />
        </Link>
        <p className="poster relative z-10 hidden max-w-[9ch] text-[clamp(4rem,7vw,6.5rem)] lg:block">
          Venda anotada é venda lembrada
        </p>
        <svg
          viewBox="0 0 100 100"
          aria-hidden
          className="pointer-events-none absolute -right-40 -bottom-56 hidden w-[38rem] rotate-6 lg:block"
        >
          <path d={burstPath} fill="#f5b800" />
        </svg>
      </div>
      <main className="flex justify-center bg-card px-5 py-8 sm:px-10 lg:items-center">
        <div className="w-full max-w-md">
          <h1 className="poster text-4xl">{title}</h1>
          {text && <p className="mt-2 text-muted-foreground">{text}</p>}
          <div className="mt-7">{children}</div>
        </div>
      </main>
    </div>
  )
}

export function FormError({ children }: { children?: string | null }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-md border border-danger px-3 py-2 text-sm font-medium text-danger">
      {children}
    </p>
  )
}
