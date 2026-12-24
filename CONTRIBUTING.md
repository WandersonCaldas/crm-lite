# Como contribuir

Obrigado pelo interesse. Relatos de problemas, ideias, documentação e código são bem-vindos.

## Relatar um problema ou sugerir

Abra uma [issue](https://github.com/WandersonCaldas/crm-lite/issues) contando o que você fez, o que esperava e o que aconteceu. Ajuda muito informar a versão, o navegador e o trecho de `docker compose logs app`. **Remova dados de clientes** de textos e capturas de tela.

Falhas de segurança seguem outro caminho: veja [SECURITY.md](SECURITY.md).

## Enviar código

1. Para mudanças grandes, combine antes em uma issue.
2. Faça um fork e crie um branch a partir de `main`.
3. Siga o [guia de desenvolvimento](docs/desenvolvimento.md) para rodar o projeto e os testes.
4. Abra o pull request explicando o problema e a solução. Mudou alguma tela? Inclua capturas em celular e desktop, nos temas claro e escuro.

O que se espera do código:

- Simplicidade: sem camadas ou bibliotecas novas sem necessidade clara.
- Identificadores em inglês; interface, mensagens e documentação em português do Brasil.
- Regra de negócio nova ou corrigida vem com teste.
- `dotnet test`, `npm run lint`, `npm test` e `npm run build` sem falhas nem avisos.
- Mensagens de commit no formato `feat(web): ...`, `fix(api): ...`, `docs: ...`.

## Fora do escopo

Para continuar simples, o projeto não aceita multiempresa na mesma instalação, planos pagos, microserviços ou dependência obrigatória de serviços externos.

Ao contribuir, você concorda que seu código seja distribuído sob a [licença MIT](LICENSE).
