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
