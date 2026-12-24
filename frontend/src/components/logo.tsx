import { useState } from 'react'
import { useSetup } from '@/lib/query'
import { cn } from '@/lib/utils'

/** Estrela de oferta, o "splash" dos cartazes de promoção. */
export const burstPath = (() => {
  const points = 12
  const steps = Array.from({ length: points * 2 }, (_, i) => {
    const radius = i % 2 ? 36 : 47
    const angle = (Math.PI * i) / points - Math.PI / 2 + 0.12
    return `${(50 + radius * Math.cos(angle)).toFixed(1)} ${(50 + radius * Math.sin(angle)).toFixed(1)}`
  })
  return `M${steps.join('L')}Z`
})()

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn('size-8', className)}>
      <path d={burstPath} className="fill-[#17181c] dark:fill-brand" />
      <path
        d="M33 52l12 12 23-27"
        fill="none"
        strokeWidth="10"
        strokeLinecap="square"
        className="stroke-brand dark:stroke-[#17181c]"
      />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark />
      <span className="poster text-[1.375rem] whitespace-nowrap">CRM Lite</span>
    </span>
  )
}

/** Logo da empresa, quando enviada, ou a do CRM Lite. */
export function BrandLogo({ large }: { large?: boolean }) {
  const { data, isPending } = useSetup()
  const [broken, setBroken] = useState<string | null>(null)
  const version = data?.logoVersion
  if (isPending) return <Logo className="invisible" />
  if (!version || version === broken) return <Logo />
  return (
    <CompanyLogo
      src={`/api/company/logo/${version}`}
      onError={() => setBroken(version)}
      className={large ? 'h-12 max-w-56 lg:h-24 lg:max-w-80 lg:p-3' : 'h-10 max-w-36 lg:h-11'}
    />
  )
}

/** O fundo branco mantém qualquer logo legível no topo amarelo e no tema escuro. */
export function CompanyLogo({ className, ...props }: { src: string; onError?: () => void; className?: string }) {
  return (
    <span className={cn('flex w-fit rounded-md bg-white p-1.5', className)}>
      <img {...props} alt="Logo da empresa" className="h-full max-w-full object-contain" />
    </span>
  )
}
