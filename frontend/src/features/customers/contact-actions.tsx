import { Mail, MessageCircle, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { phone as formatPhone, whatsappUrl } from '@/lib/format'

type Channels = { phone: string | null; email: string | null }

/** Botões de contato direto. A ligação é a ação principal e mostra o número. */
export function ContactActions({ phone, email }: Channels) {
  return (
    <div className="flex flex-wrap gap-2">
      {phone && (
        <>
          <Button asChild>
            <a href={`tel:${phone}`} className="tabular">
              <Phone /> Ligar {formatPhone(phone)}
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={whatsappUrl(phone)} target="_blank" rel="noreferrer">
              <MessageCircle /> WhatsApp
            </a>
          </Button>
        </>
      )}
      {email && (
        <Button asChild variant="outline">
          <a href={`mailto:${email}`} title={email}>
            <Mail /> E-mail
          </a>
        </Button>
      )}
    </div>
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
          <a href={`mailto:${email}`} aria-label={`E-mail para ${name}`} title={email}>
            <Mail />
          </a>
        </Button>
      )}
    </>
  )
}
