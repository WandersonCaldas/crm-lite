# Segurança

## Versões com suporte

Correções de segurança são publicadas para a versão mais recente.

## Relatar uma vulnerabilidade

**Não descreva a falha em uma issue pública.**

1. Na aba [Security](https://github.com/WandersonCaldas/crm-lite/security) do repositório, use **Report a vulnerability**, se o botão estiver disponível.
2. Se não estiver, abra uma issue com o título "Contato de segurança", **sem nenhum detalhe**, e o mantenedor combinará um canal privado.

Informe a versão, os passos para reproduzir e o impacto. Teste apenas em instalações suas e com dados fictícios.

## Como o CRM protege os dados

- Senhas guardadas com hash PBKDF2, mínimo de 10 caracteres e bloqueio temporário após erros seguidos.
- Sessão em cookie `HttpOnly` e `SameSite=Strict`, encerrada quando a conta é desativada ou a senha muda.
- Proteção contra CSRF, política de conteúdo (CSP) restritiva e limite de tentativas de login.
- Senha do banco gerada em cada instalação. O banco não tem porta exposta.
- O CRM responde só no próprio computador até que você decida o contrário.
- O contêiner roda sem privilégios de administrador, e dados da API não ficam no cache do navegador.

## O que depende de você

HTTPS, backups, atualizações, senhas fortes e a guarda dos arquivos de backup, que contêm dados pessoais. Veja [Produção](docs/producao.md) e [Backup](docs/backup.md).
