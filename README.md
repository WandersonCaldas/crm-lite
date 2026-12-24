<p align="center">
  <a href="docs/imagens/capa.png"><img src="docs/imagens/capa.png" alt="CRM Lite: o CRM do pequeno negócio, por R$ 0,00 de mensalidade" width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/WandersonCaldas/crm-lite/actions/workflows/ci.yml"><img src="https://github.com/WandersonCaldas/crm-lite/actions/workflows/ci.yml/badge.svg?branch=main" alt="Situação do CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/WandersonCaldas/crm-lite?label=licen%C3%A7a&color=ffc91f" alt="Licença MIT"></a>
  <img src="https://img.shields.io/badge/.NET-10-17181c" alt=".NET 10">
  <img src="https://img.shields.io/badge/React-19-17181c" alt="React 19">
  <img src="https://img.shields.io/badge/PostgreSQL-17-17181c" alt="PostgreSQL 17">
</p>

# CRM Lite

CRM gratuito e de código aberto para pequenos negócios brasileiros. Reúne clientes, funil de vendas, agenda, tarefas e relatórios em um sistema em português, instalado no seu próprio computador ou servidor.

Não tem mensalidade, limite de usuários nem versão paga. Os dados ficam com você, e nenhuma função depende de serviços externos.

[Instalar](#instalação-rápida) · [Ver as telas](#telas) · [Documentação](docs/README.md) · [Perguntas frequentes](docs/faq.md)

## Telas

As imagens são do sistema em funcionamento, com os dados fictícios de demonstração.

**Hoje:** quanto foi vendido no mês, o que fazer agora e quais negócios estão perto de fechar.

![Tela Hoje, com vendas do mês, tarefas, compromissos e negócios perto de fechar](docs/imagens/hoje.webp)

**Funil de vendas:** arraste os negócios entre as etapas com o mouse, o dedo ou o teclado.

![Funil de vendas em colunas, com o total em reais de cada etapa](docs/imagens/funil.webp)

| Cliente, com contato direto e histórico | Agenda da semana |
| --- | --- |
| ![Página do cliente](docs/imagens/cliente.webp) | ![Agenda semanal](docs/imagens/agenda.webp) |
| **Leads, por situação e tempo de espera** | **Relatórios, no tema escuro** |
| ![Lista de leads](docs/imagens/leads.webp) | ![Relatórios de vendas no tema escuro](docs/imagens/relatorios-escuro.webp) |

**No celular:**

<p>
  <img src="docs/imagens/hoje-celular.webp" alt="Tela Hoje no celular" width="24%">
  <img src="docs/imagens/funil-celular.webp" alt="Funil no celular" width="24%">
  <img src="docs/imagens/cliente-celular.webp" alt="Cliente no celular" width="24%">
  <img src="docs/imagens/tarefas-celular.webp" alt="Tarefas no celular" width="24%">
</p>

## Funcionalidades

- **Leads:** origem, situação, tempo de espera e conversão em cliente com um botão.
- **Clientes e contatos:** empresas e pessoas, com validação de CPF e CNPJ, inclusive o alfanumérico. Atalhos para ligar, abrir o WhatsApp ou escrever um e-mail.
- **Funil Kanban:** etapas, cores e chance de fechamento configuráveis, com motivo registrado nas perdas.
- **Agenda:** semana, mês e lista, com filtro por responsável.
- **Tarefas e lembretes:** prazo, prioridade e avisos dentro do CRM.
- **Histórico:** ligações, reuniões, mensagens e anotações por cliente, lead e oportunidade.
- **Relatórios:** vendas, conversão, ticket médio, origem dos leads, motivos de perda e desempenho da equipe, com exportação em CSV.
- **Equipe:** administradores e vendedores, sem limite de usuários.
- **Sua marca:** a logo da empresa no topo do CRM e na tela de entrada.
- **Em qualquer tela:** celular, tablet e computador, temas claro e escuro e instalação como aplicativo (PWA).

O CRM Lite **não** emite nota fiscal, não controla estoque, não envia mensagens por você e atende uma empresa por instalação.

## Instalação rápida

Você precisa do [Docker](https://docs.docker.com/get-started/get-docker/) e do [Git](https://git-scm.com/downloads).

```bash
git clone https://github.com/WandersonCaldas/crm-lite.git
cd crm-lite
docker compose up -d
```

A primeira execução leva alguns minutos. Se nunca usou o terminal, siga o [guia passo a passo](docs/instalacao.md).

### Primeiro acesso

1. Abra <http://localhost:8080/app>.
2. Informe a empresa e crie a conta de administrador. Não existe usuário ou senha padrão.
3. Para conhecer o sistema com clientes e vendas fictícios, marque **Carregar dados de demonstração**.

### Configuração

Nada é obrigatório. Porta, fuso horário e acesso pela rede ficam no arquivo `.env`: copie o [`.env.example`](.env.example) e veja as [opções](docs/instalacao.md#configuração).

Por segurança, só o computador da instalação acessa o CRM. Para usar com a equipe e no celular, com HTTPS automático, siga o guia de [produção](docs/producao.md).

## Documentação

| Guia | Conteúdo |
| --- | --- |
| [Instalação](docs/instalacao.md) | Do zero ao primeiro acesso, sem conhecimento técnico |
| [Utilização](docs/utilizacao.md) | Cada tela, no dia a dia |
| [Produção](docs/producao.md) | Domínio, HTTPS e rede local |
| [Atualização](docs/atualizacao.md) | Trocar de versão e voltar atrás |
| [Backup](docs/backup.md) e [Restauração](docs/restauracao.md) | Proteger e recuperar os dados |
| [Desenvolvimento](docs/desenvolvimento.md) | Rodar, testar e alterar o código |
| [Perguntas frequentes](docs/faq.md) | Respostas curtas |

## Tecnologias e arquitetura

| Parte | Tecnologias |
| --- | --- |
| API | .NET 10, ASP.NET Core, Entity Framework Core, Scalar |
| Interface | React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, dnd kit |
| Banco | PostgreSQL 17 |
| Execução | Docker Compose, com Caddy opcional para HTTPS |
| Testes | xUnit com PostgreSQL real, Vitest, Playwright e axe |

```mermaid
flowchart LR
  N[Navegador ou aplicativo PWA] -->|"HTTPS (opcional)"| C[Caddy]
  N --> A
  C --> A
  subgraph Docker Compose
    C
    A["app: API .NET + interface React"] --> D[("db: PostgreSQL")]
  end
```

A arquitetura é simples de propósito: um projeto .NET, organizado por funcionalidade, serve a API e a interface compilada. Não há microserviços, CQRS ou camadas sem uso. A sessão fica em cookie `HttpOnly` da mesma origem, e a senha do banco é gerada em cada instalação. Mais detalhes em [desenvolvimento](docs/desenvolvimento.md) e [segurança](SECURITY.md).

## Contribuição

Relatos, ideias e código são bem-vindos. Comece por [CONTRIBUTING.md](CONTRIBUTING.md). Falhas de segurança seguem o [SECURITY.md](SECURITY.md). As mudanças de cada versão estão no [CHANGELOG.md](CHANGELOG.md).

## Licença e autoria

Distribuído sob a [licença MIT](LICENSE). Criado e mantido por [Wanderson Caldas](https://github.com/WandersonCaldas).
