# Desenvolvimento

## Visão geral

```
backend/CrmLite.Api      API .NET 10 (projeto único)
  Domain/                entidades
  Data/                  DbContext, migrations e dados de demonstração
  Features/<Área>/       endpoints e DTOs de cada funcionalidade
  Common/                autenticação, erros, paginação e utilidades
backend/CrmLite.Tests    testes de integração com PostgreSQL real
frontend/src
  app/                   rotas, navegação, busca e avisos
  components/            componentes compartilhados (ui/ vem do shadcn/ui)
  features/<área>/       telas
  lib/                   cliente da API, tipos, formatos e hooks
e2e/                     testes de ponta a ponta com Playwright
```

Em produção há um só processo: a API também entrega a interface compilada. Por isso não há CORS, e a sessão é um cookie `HttpOnly` da mesma origem.

Decisões que valem conhecer antes de mudar algo:

- **Sem camadas extras.** Os endpoints usam o `DbContext` diretamente. Não há CQRS, MediatR nem repositório genérico.
- **Toda escrita exige o header `X-CRM: 1`**, que um formulário de outro site não consegue enviar. É a segunda barreira contra CSRF, junto do cookie `SameSite=Strict`.
- **O frontend invalida todas as consultas depois de cada escrita.** Os dados são muito interligados, e só o que está na tela é buscado de novo.
- **Datas:** instantes trafegam em UTC; prazos são datas puras (`yyyy-MM-dd`). "Hoje" segue `App:TimeZone` no servidor.

## Rodar localmente

Requisitos: .NET SDK 10, Node 24 e Docker (para o banco).

```bash
# banco de desenvolvimento
docker run -d --name crmlite-pg -p 127.0.0.1:5432:5432 \
  -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=crmlite postgres:17-alpine

# API em http://localhost:8080 (Scalar em /scalar)
export ConnectionStrings__Default="Host=localhost;Username=postgres;Password=dev;Database=crmlite"
dotnet run --project backend/CrmLite.Api

# interface em http://localhost:5173, em outro terminal
cd frontend
npm install
npm run dev
```

As migrations são aplicadas quando a API inicia.

## Testes

```bash
# backend: cada execução cria e descarta o próprio banco
CRMLITE_TEST_DB="Host=localhost;Username=postgres;Password=dev" dotnet test backend/CrmLite.slnx

# frontend
cd frontend && npm run lint && npm test && npm run build
```

Os testes de ponta a ponta precisam de uma instalação **vazia**, pois começam pelo primeiro acesso:

```bash
printf 'COMPOSE_PROJECT_NAME=crme2e\nCRMLITE_PORT=8099\n' > /tmp/e2e.env
docker compose --env-file /tmp/e2e.env up -d --build --wait
cd e2e && npm install && npx playwright install chromium
BASE_URL=http://localhost:8099 npm test
cd .. && docker compose --env-file /tmp/e2e.env down -v
```

## Criar uma migration

```bash
dotnet tool install --global dotnet-ef
dotnet ef migrations add NomeDaMudanca --project backend/CrmLite.Api --output-dir Data/Migrations
```

## Publicar uma versão

1. Atualize `CHANGELOG.md`, a versão em `frontend/package.json` e `frontend/package-lock.json` e o padrão de `CRMLITE_VERSION` em `docker-compose.yml`.
2. Espere o CI passar na `main`.
3. Crie a tag `vX.Y.Z` e a release com o trecho do changelog.
