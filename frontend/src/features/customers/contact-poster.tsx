import type { ReactNode } from 'react'
import { Mail, MessageCircle, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { phone as formatPhone, whatsappUrl } from '@/lib/format'
import { cn } from '@/lib/utils'

type Channels = { phone: string | null; email: string | null }

const action =
  'flex h-12 flex-1 items-center justify-center gap-2 rounded-sm px-4 font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 active:translate-y-px sm:h-11 sm:flex-none [&_svg]:size-4 [&_svg]:shrink-0'

/** O telefone em letra de cartaz: é para ele que se abre a ficha de alguém. */
export function ContactPoster({
  person,
  role,
  phone,
  email,
  onAdd,
  quiet,
  children,
}: Channels & {
  /** Omita quando o título da página já diz o nome. */
  person?: string
  role?: string | null
  onAdd: () => void
  /** Sem o amarelo, para quem não está mais em atendimento. */
  quiet?: boolean
  children?: ReactNode
}) {
  const filled = quiet
    ? 'bg-primary text-primary-foreground hover:bg-primary/85'
    : 'bg-brand-foreground text-white hover:bg-brand-foreground/85'
  const plain = quiet ? 'hover:bg-foreground/10' : 'hover:bg-brand-foreground/10'
  return (
    <section
      aria-label="Contato"
      className={cn(
        'flex h-full flex-col justify-between gap-6 rounded-md p-4 sm:p-6',
        quiet ? 'bg-secondary text-secondary-foreground' : 'bg-brand text-brand-foreground',
      )}
    >
      <div className="min-w-0">
        {person && (
          <p className="mb-2 leading-snug">
            <span className="font-bold">{person}</span>
            {role && <span className="block text-sm sm:ml-2 sm:inline">{role}</span>}
          </p>
        )}
        {phone ? (
          <a
            href={`tel:${phone}`}
            className="poster tabular block w-fit py-1 rounded-sm text-[2.625rem] whitespace-nowrap outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:text-6xl lg:text-7xl"
          >
            {formatPhone(phone)}
          </a>
        ) : email ? (
          <a
            href={`mailto:${encodeURIComponent(email)}`}
            className="poster block rounded-sm py-1 text-3xl break-words outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:text-4xl"
          >
            {email}
          </a>
        ) : (
          <p className="poster py-1 text-4xl sm:text-5xl">Sem telefone</p>
        )}
        {children}
      </div>
      <div className="flex gap-1 sm:gap-2">
        {phone && (
          <>
            <a href={`tel:${phone}`} className={cn(action, filled)}>
              <Phone aria-hidden /> Ligar
            </a>
            <a href={whatsappUrl(phone)} target="_blank" rel="noreferrer" className={cn(action, plain)}>
              <MessageCircle aria-hidden className="max-sm:hidden" /> WhatsApp
            </a>
          </>
        )}
        {email && (
          <a href={`mailto:${encodeURIComponent(email)}`} title={email} className={cn(action, phone ? plain : filled)}>
            <Mail aria-hidden className={cn(phone && 'max-sm:hidden')} /> E-mail
          </a>
        )}
        {!phone && !email && (
          <button type="button" onClick={onAdd} className={cn(action, filled)}>
            Adicionar telefone ou e-mail
          </button>
        )}
      </div>
    </section>
  )
}

export function ContactIcons({ name, phone, email }: Channels & { name: string }) {
  return (
    <>
      {phone && (
        <>
          <Button asChild variant="ghost" size="icon">
            <a href={`tel:${phone}`} aria-label={`Ligar para ${name}`} title={formatPhone(phone)}>
              <Phone />
            </a>
          </Button>
          <Button asChild variant="ghost" size="icon">
            <a
              href={whatsappUrl(phone)}
              target="_blank"
              rel="noreferrer"
              aria-label={`WhatsApp de ${name}`}
              title="WhatsApp"
            >
              <MessageCircle />
            </a>
          </Button>
        </>
      )}
      {email && (
        <Button asChild variant="ghost" size="icon">
          <a href={`mailto:${encodeURIComponent(email)}`} aria-label={`E-mail para ${name}`} title={email}>
            <Mail />
          </a>
        </Button>
      )}
    </>
  )
}
