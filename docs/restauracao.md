# Restauração

Use para recuperar dados perdidos ou levar o CRM para outro computador.

> **Atenção:** a restauração substitui **todos** os dados atuais pelos do arquivo. O que foi cadastrado depois do backup se perde. Na dúvida, faça antes um [backup](backup.md) da situação atual.

## Restaurar

Dentro da pasta `crm-lite`:

```bash
./scripts/restore.sh backups/crm-lite-20270115-020000.dump
```

Troque o nome pelo do seu arquivo. Para ver os que existem, rode `ls backups`.

O script confere o arquivo, pede para você digitar `restaurar`, desliga o CRM, troca os dados e liga de novo. Se algo falhar no meio, os dados anteriores são mantidos.

Depois, entre com um e-mail e senha que existiam **na data do backup**.

No Windows, rode no **Git Bash**, que vem com o [Git](https://git-scm.com/downloads). O PowerShell não executa esse script. Para uso em scripts, sem pergunta, acrescente `--sim` ao final.

## Mudar de computador ou servidor

1. No computador antigo, faça um backup e copie o arquivo `.dump` (e o `.env`, se existir) para o novo.
2. No novo, [instale o CRM](instalacao.md) com a mesma versão ou uma mais recente, **sem fazer o primeiro acesso**.
3. Dentro da pasta `crm-lite`, restaure o arquivo copiado: `./scripts/restore.sh /caminho/do/ARQUIVO.dump`.
4. Entre com o e-mail e a senha de sempre e confira. Só então desligue o antigo.

A senha do banco não precisa ser copiada: cada instalação tem a sua.

## Testar um backup sem mexer no CRM em uso

Instale uma segunda cópia, com outro nome e outra porta, e restaure nela. Comece na pasta onde está a `crm-lite`, não dentro dela. No Windows, use o Git Bash:

```bash
git clone https://github.com/WandersonCaldas/crm-lite.git crm-teste
cd crm-teste
printf 'COMPOSE_PROJECT_NAME=crmteste\nCRMLITE_PORT=8099\n' > .env
docker compose up -d
./scripts/restore.sh ../crm-lite/backups/ARQUIVO.dump
```

Abra <http://localhost:8099/app> e confira. Para apagar **apenas a cópia de teste**, rode dentro de `crm-teste`:

```bash
docker compose down -v
```
