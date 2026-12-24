import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, Check, Copy, Moon, Sun } from 'lucide-react'
import { Link } from 'react-router'
import { burstPath, Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import agenda from './images/agenda.webp'
import customer from './images/cliente.webp'
import pipeline from './images/funil.webp'
import pipelineMobile from './images/funil-celular.webp'
import reports from './images/relatorios-escuro.webp'
import tasksMobile from './images/tarefas-celular.webp'
import today from './images/hoje.webp'
import todayMobile from './images/hoje-celular.webp'

const repository = 'https://github.com/WandersonCaldas/crm-lite'
const docs = `${repository}/blob/main/docs`
const commands = `git clone ${repository}.git
cd crm-lite
docker compose up -d`

export default function LandingPage() {
  useEffect(() => {
    document.title = 'CRM Lite: CRM gratuito e de código aberto para pequenos negócios'
  }, [])
  return (
    <div className="overflow-x-clip bg-card">
      <Header />
      <main>
        <Hero />
        <Tour />
        <Included />
        <Phone />
        <Difference />
        <Install />
        <Author />
      </main>
      <Footer />
    </div>
  )
}

const container = 'mx-auto w-full max-w-7xl px-5 sm:px-8'
const heading = 'poster text-[clamp(2.5rem,6vw,4.5rem)] text-balance'

function Header() {
  const [, setTheme] = useTheme()
  return (
    <header className="bg-brand text-brand-foreground">
      <div className={cn(container, 'flex h-16 items-center gap-1 sm:gap-2')}>
        <Link
          to="/"
          aria-label="CRM Lite"
          className="mr-auto rounded-sm [&_path:first-child]:fill-[#17181c] [&_path:last-child]:stroke-brand"
        >
          <Logo />
        </Link>
        <nav aria-label="Seções" className="mr-2 hidden items-center gap-6 font-semibold md:flex">
          <a href="#telas" className="py-3 hover:underline">Telas</a>
          <a href="#instalar" className="py-3 hover:underline">Instalação</a>
          <a href="#autor" className="py-3 hover:underline">Autor</a>
          <a href={repository} className="py-3 hover:underline">GitHub</a>
        </nav>
        <button
          type="button"
          aria-label="Alternar tema claro e escuro"
          onClick={() => setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark')}
          className="flex size-11 items-center justify-center rounded-md hover:bg-black/10"
        >
          <Sun className="hidden size-5 dark:block" />
          <Moon className="size-5 dark:hidden" />
        </button>
        <Button asChild className="bg-[#17181c] text-white hover:bg-[#17181c]/85">
          <Link to="/app">Abrir CRM</Link>
        </Button>
      </div>
    </header>
  )
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-brand text-brand-foreground">
      <svg
        viewBox="0 0 100 100"
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-64 w-[56rem] rotate-3 max-lg:hidden"
      >
        <path d={burstPath} fill="#f5b800" />
      </svg>
      <div className={cn(container, 'relative pt-8 sm:pt-12')}>
        <div className="grid items-end gap-x-12 gap-y-6 lg:grid-cols-[1.15fr_1fr]">
          <h1 className="poster text-[clamp(3.25rem,10.2vw,8.25rem)] leading-[0.86]">
            O CRM do pequeno negócio
          </h1>
          <div className="lg:justify-self-end">
            <p className="font-bold">Mensalidade, para a equipe inteira</p>
            <p className="poster flex items-start text-[clamp(6.5rem,17vw,13rem)] leading-[0.8]">
              <span className="sr-only">R$ 0,00</span>
              <span aria-hidden className="mt-[0.06em] mr-[0.08em] text-[0.34em]">R$</span>
              <span aria-hidden>0</span>
              <span aria-hidden className="mt-[0.06em] ml-[0.04em] text-[0.34em]">,00</span>
            </p>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-5">
          <p className="max-w-[46ch] text-lg font-medium">
            Clientes, funil de vendas, agenda e tarefas em um sistema só, em português e instalado no seu próprio
            computador ou servidor.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild className="h-12 bg-[#17181c] px-6 text-base text-white hover:bg-[#17181c]/85 sm:h-12">
              <a href="#instalar">
                Instalar agora <ArrowRight />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-12 border-2 border-[#17181c] bg-transparent px-6 text-base text-[#17181c] hover:bg-black/10 hover:text-[#17181c] sm:h-12 dark:border-[#17181c] dark:bg-transparent dark:hover:bg-black/10"
            >
              <a href={repository}>Ver o código</a>
            </Button>
          </div>
        </div>
        <div className="mt-10 sm:mt-14">
          <Shot
            src={today}
            alt="Tela Hoje do CRM Lite: vendas fechadas no mês, tarefas e compromissos do dia e negócios perto de fechar"
            className="rounded-b-none border-b-0"
            eager
          />
        </div>
      </div>
    </section>
  )
}

function Shot({
  src,
  alt,
  className,
  eager,
}: {
  src: string
  alt: string
  className?: string
  eager?: boolean
}) {
  return (
    // No celular mostra um recorte ampliado: a tela inteira de desktop ficaria ilegível.
    <div className={cn('overflow-hidden rounded-md border-2 border-[#17181c] dark:border-border', className)}>
      <img
        src={src}
        alt={alt}
        width={1440}
        height={900}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
        className="h-auto w-full max-sm:w-[190%] max-sm:max-w-none"
      />
    </div>
  )
}

function Tour() {
  return (
    <section id="telas" className={cn(container, 'scroll-mt-6 pt-16 sm:pt-24')}>
      <h2 className={cn(heading, 'max-w-[18ch]')}>Do primeiro contato à venda fechada</h2>
      <p className="mt-3 max-w-prose text-muted-foreground">
        As imagens desta página são do próprio sistema, com os dados fictícios que você pode carregar na instalação.
      </p>
      <Step title="Arraste o negócio até o Ganho" image={pipeline} alt="Funil de vendas em colunas, com os negócios de cada etapa e o total em reais">
        O funil mostra quanto dinheiro está em cada etapa. Mova os cartões com o mouse, o dedo ou o teclado, e mude as
        etapas para combinar com o jeito que a sua empresa vende. Quando um negócio se perde, o motivo fica anotado.
      </Step>
      <Step title="Abra o cliente e saiba onde a conversa parou" image={customer} alt="Página de um cliente com histórico de interações, contatos, oportunidades e tarefas" flip>
        Ligações, reuniões, e-mails e mensagens ficam em ordem na página do cliente, junto dos contatos, dos negócios e
        do que falta fazer. O botão de WhatsApp abre a conversa com o número cadastrado.
      </Step>
      <Step title="Veja a semana inteira da equipe" image={agenda} alt="Agenda semanal com reuniões, ligações e visitas nos horários marcados">
        Reuniões, ligações e visitas aparecem na altura do horário em que acontecem. Tarefas têm prazo e lembrete, e o
        que atrasou vai para o topo da lista.
      </Step>
      <Step title="Descubra o que vende e por que se perde" image={reports} alt="Relatórios de vendas no tema escuro, com total vendido, conversão, motivos de perda e desempenho da equipe" flip>
        Vendas por mês, conversão, ticket médio, origem dos leads, motivos de perda e resultado por vendedor. Dá para
        exportar as vendas em CSV e abrir no Excel. Prefere tela escura? O sistema inteiro acompanha.
      </Step>
    </section>
  )
}

function Step({
  title,
  image,
  alt,
  flip,
  children,
}: {
  title: string
  image: string
  alt: string
  flip?: boolean
  children: ReactNode
}) {
  return (
    <article
      className={cn(
        'mt-14 grid grid-cols-1 items-center gap-x-12 gap-y-5 sm:mt-20',
        flip ? 'lg:grid-cols-[1.9fr_1fr]' : 'lg:grid-cols-[1fr_1.9fr]',
      )}
    >
      <div className={cn(flip && 'lg:order-last')}>
        <h3 className="poster text-[clamp(1.875rem,3.4vw,2.75rem)] text-balance">{title}</h3>
        <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted-foreground">{children}</p>
      </div>
      <Shot src={image} alt={alt} className={flip ? 'lg:-ml-[8vw]' : 'lg:-mr-[8vw]'} />
    </article>
  )
}

const included = [
  ['Leads', 'Origem, situação e conversão em cliente com um botão.'],
  ['Clientes e contatos', 'Empresas e pessoas, com CNPJ e CPF conferidos.'],
  ['Funil de vendas', 'Etapas, cores e chance de fechamento configuráveis.'],
  ['Agenda', 'Semana, mês e lista, com filtro por responsável.'],
  ['Tarefas e lembretes', 'Prazo, prioridade e avisos dentro do CRM.'],
  ['Histórico', 'Toda conversa registrada por cliente, lead e negócio.'],
  ['Painel do dia', 'O que fechar, quem procurar e como está o mês.'],
  ['Relatórios', 'Por período e responsável, com exportação em CSV.'],
  ['Equipe', 'Administradores e vendedores, sem limite de usuários.'],
  ['Busca geral', 'Encontra clientes, contatos, negócios e leads.'],
]

function Included() {
  return (
    <section className={cn(container, 'pt-20 sm:pt-28')}>
      <h2 className={heading}>O que vem junto</h2>
      <dl className="mt-8 border-t-2 border-foreground md:columns-2 md:gap-12">
        {included.map(([name, text]) => (
          <div key={name} className="flex break-inside-avoid flex-col border-b py-4 sm:flex-row sm:gap-6">
            <dt className="shrink-0 text-lg font-bold sm:w-48">{name}</dt>
            <dd className="text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Phone() {
  return (
    <section className="mt-20 overflow-hidden bg-[#17181c] text-white sm:mt-28">
      <div className={cn(container, 'grid gap-x-12 gap-y-10 pt-14 sm:pt-20 lg:grid-cols-[1fr_1.35fr]')}>
        <div className="lg:pb-20">
          <h2 className={cn(heading, 'text-brand')}>No balcão, na rua, no celular</h2>
          <p className="mt-5 max-w-prose text-[1.0625rem] leading-relaxed text-white/80">
            Todas as telas foram feitas primeiro para o celular. Com o CRM em um endereço HTTPS, o navegador oferece a
            instalação como aplicativo, com ícone na tela inicial e sem passar por loja.
          </p>
        </div>
        <div className="flex items-start justify-center gap-4 sm:gap-6">
          {[
            [todayMobile, 'Tela Hoje no celular'],
            [pipelineMobile, 'Funil de vendas no celular'],
            [tasksMobile, 'Lista de tarefas no celular'],
          ].map(([src, alt], index) => (
            <img
              key={alt}
              src={src}
              alt={alt}
              width={390}
              height={844}
              loading="lazy"
              className={cn(
                '-mb-24 h-auto w-[44%] max-w-64 rounded-t-xl border-4 border-b-0 border-white/20 sm:w-[31%]',
                index === 1 && 'mt-10',
                index === 2 && 'mt-20 max-sm:hidden',
              )}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

function Difference() {
  return (
    <section className={cn(container, 'pt-20 sm:pt-28')}>
      <h2 className={cn(heading, 'max-w-[16ch]')}>Seus clientes ficam com você</h2>
      <div className="mt-8 grid gap-x-12 gap-y-8 text-[1.0625rem] leading-relaxed lg:grid-cols-2">
        <p>
          O CRM Lite roda inteiro na sua máquina ou no servidor que você escolher. O banco de dados é seu, o backup é um
          arquivo que você guarda onde quiser e nenhuma função depende de serviço de terceiros.
        </p>
        <p>
          O código é aberto, sob a licença MIT. Você pode ler, adaptar e usar em qualquer empresa, inclusive para
          prestar serviço. Não existe versão paga com o que falta aqui: esta é a única versão.
        </p>
      </div>
      <p className="mt-8 max-w-prose border-t pt-5 text-muted-foreground">
        <strong className="text-foreground">Quando ele não serve:</strong> cada instalação atende uma empresa, e o
        sistema não emite nota fiscal, não controla estoque e não envia mensagens por você.
      </p>
    </section>
  )
}

function Install() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(commands)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <section id="instalar" className="mt-20 scroll-mt-0 bg-brand py-14 text-brand-foreground sm:mt-28 sm:py-20">
      <div className={cn(container, 'grid grid-cols-1 items-start gap-x-12 gap-y-8 lg:grid-cols-[1fr_1.35fr]')}>
        <div>
          <h2 className={heading}>Três comandos e está no ar</h2>
          <p className="mt-4 text-[1.0625rem] leading-relaxed font-medium">
            Você precisa do Docker e do Git. Depois dos comandos, abra <strong>http://localhost:8080/app</strong>, crie a
            conta de administrador e, se quiser, carregue os dados de demonstração.
          </p>
          <p className="mt-5 flex flex-wrap gap-x-6 font-bold underline underline-offset-4">
            <a className="py-2" href={`${docs}/instalacao.md`}>Guia de instalação</a>
            <a className="py-2" href={`${docs}/producao.md`}>Uso em produção</a>
            <a className="py-2" href={`${docs}/backup.md`}>Backup</a>
          </p>
        </div>
        <div className="rounded-md bg-[#17181c] text-white">
          <div className="flex items-center justify-between border-b border-white/15 py-1.5 pr-1.5 pl-5">
            <span className="text-sm text-white/70">Terminal</span>
            <Button
              variant="ghost"
              className="text-white hover:bg-white/10 hover:text-white dark:hover:bg-white/10"
              onClick={copy}
            >
              {copied ? <Check /> : <Copy />} {copied ? 'Copiado' : 'Copiar'}
            </Button>
          </div>
          <pre className="overflow-x-auto p-5 font-mono text-[0.9375rem] leading-loose" tabIndex={0}>
            {commands}
          </pre>
        </div>
      </div>
    </section>
  )
}

function Author() {
  const link = 'font-semibold text-link underline underline-offset-4'
  return (
    <section id="autor" className={cn(container, 'grid gap-x-12 gap-y-6 py-20 sm:py-28 lg:grid-cols-[1fr_1.35fr]')}>
      <h2 className={heading}>Quem faz</h2>
      <div className="max-w-prose text-[1.0625rem] leading-relaxed">
        <p className="poster text-3xl">Wanderson Caldas</p>
        <p className="mt-4">
          Criador e mantenedor do CRM Lite, publicado como projeto aberto e portfólio. A API é feita em .NET 10 com
          PostgreSQL, a interface em React e TypeScript, e tudo sobe com Docker Compose.
        </p>
        <p className="mt-4">
          No GitHub há outros projetos dele em .NET, como o{' '}
          <a className={link} href="https://github.com/WandersonCaldas/auth-service-dotnet">serviço de autenticação</a> e
          o <a className={link} href="https://github.com/WandersonCaldas/AgendadorICS">gerador de convites de agenda</a>.
        </p>
        <p className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <a href="https://github.com/WandersonCaldas">Perfil no GitHub</a>
          </Button>
          <Button asChild variant="outline">
            <a href={`${repository}/issues`}>Relatar problema ou sugerir melhoria</a>
          </Button>
        </p>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="border-t">
      <div className={cn(container, 'flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6 text-sm')}>
        <p className="text-muted-foreground">CRM Lite, software livre sob a licença MIT.</p>
        <p className="flex flex-wrap gap-x-6 font-semibold">
          <a className="py-2 hover:underline" href={repository}>Código-fonte</a>
          <a className="py-2 hover:underline" href={`${repository}/tree/main/docs`}>Documentação</a>
          <a className="py-2 hover:underline" href={`${repository}/blob/main/LICENSE`}>Licença</a>
        </p>
      </div>
    </footer>
  )
}
