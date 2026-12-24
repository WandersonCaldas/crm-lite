# Atualização

Leia antes o que mudou no [CHANGELOG](../CHANGELOG.md). Dentro da pasta `crm-lite`:

1. Faça um backup:

   ```bash
   ./scripts/backup.sh
   ```

2. Baixe a versão nova e aplique:

   ```bash
   git pull
   docker compose up -d --build
   ```

O banco é ajustado automaticamente quando o CRM inicia, e seus dados são mantidos. O sistema fica fora do ar por alguns segundos. Confira com `docker compose ps`: `app` deve aparecer como `healthy`.

Quem estiver com o CRM aberto verá o aviso **Há uma versão nova do CRM Lite** com o botão **Atualizar**.

Instalou pelo ZIP? Baixe o ZIP novo e copie o conteúdo por cima da pasta antiga, mantendo o arquivo `.env` e a pasta `backups`. Depois rode `docker compose up -d --build`.

## Voltar à versão anterior

Um banco já atualizado pode não funcionar com o código antigo. Por isso, volte o código **e** restaure o backup feito no passo 1:

```bash
git checkout v1.0.0        # a versão que você usava
docker compose up -d --build
./scripts/restore.sh backups/ARQUIVO.dump
```

Para retomar as atualizações depois, use `git checkout main`.
