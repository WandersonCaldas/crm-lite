# Status do desenvolvimento

Retomada rápida. Branch de trabalho: `develop`; `main` recebe a 1.0.0 por PR após aprovação.

## Decisões
- .NET serve API e SPA no mesmo contêiner (`app`) + PostgreSQL (`db`). Senha do banco gerada no volume `secrets`.
- Sessão por cookie HttpOnly; header `X-CRM` contra CSRF; primeiro acesso cria o administrador em `/primeiro-acesso`.
- Rotas: `/` landing, `/login`, `/app/*` CRM.
- Visual: "cartaz de preço" (amarelo + tinta preta, Archivo condensada em títulos e valores).
- Todo o desenvolvimento roda em contêineres; nada instalado no host.

## Etapas
- [x] Backend, testes e dados demo
- [ ] Telas do CRM
- [ ] Validação visual (360/768/1280, claro e escuro)
- [x] Landing com capturas reais
- [ ] E2E, revisão de segurança
- [ ] Documentação e instalação limpa
- [ ] PR da 1.0.0 para aprovação (release só depois do aval)
