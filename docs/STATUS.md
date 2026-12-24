# Status do desenvolvimento

Retomada rápida. Branch de trabalho: `develop`; `main` recebe a 1.0.0 por PR após aprovação.

## Decisões

- .NET serve API e interface no mesmo contêiner (`app`), com PostgreSQL (`db`). Senha do banco gerada no volume `secrets`.
- Sessão por cookie `HttpOnly`; header `X-CRM` contra CSRF; o primeiro acesso cria o administrador em `/primeiro-acesso`.
- Só o responsável ou um administrador exclui e transfere registros.
- Rotas: `/` apresentação, `/login`, `/app/*` CRM.
- Visual: cartaz de preço (amarelo e tinta preta, Archivo condensada em títulos e valores).

## Etapas

- [x] Backend, dados de demonstração e testes de integração
- [x] Telas do CRM e página de apresentação
- [x] Validação visual em 360, 768 e 1280 px, claro e escuro
- [x] Revisão de segurança
- [x] Testes de ponta a ponta, acessibilidade e PWA
- [x] Documentação, backup, restauração, HTTPS e instalação limpa conferidos
- [ ] Aprovação do PR da 1.0.0
- [ ] Tag `v1.0.0`, release e data no `CHANGELOG.md`

## Limitações conhecidas

- A aplicação conecta ao PostgreSQL com o usuário dono do banco, que é superusuário no contêiner.
- Uma cópia do cookie de sessão continua válida depois do logout, até expirar ou a senha mudar.
- Sem importação de clientes por planilha.
