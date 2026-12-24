# Backup

Um backup do CRM Lite é um único arquivo `.dump` com todos os dados: clientes, vendas, agenda, histórico e usuários.

## Fazer agora

Com o CRM ligado, dentro da pasta `crm-lite`:

```bash
./scripts/backup.sh
```

O arquivo vai para a pasta `backups`, com data e hora no nome. Ninguém precisa sair do sistema. O script confere se o arquivo pode ser lido antes de dar o backup como pronto.

Para gravar em outro lugar, informe a pasta: `./scripts/backup.sh /mnt/hd-externo/crm`.

### No Windows

Rode o mesmo comando no **Git Bash**, que vem com o Git para Windows. No PowerShell:

```powershell
docker compose exec -T db pg_dump -U crmlite -d crmlite -Fc -f /tmp/crm.dump
docker compose cp db:/tmp/crm.dump ./crm-lite.dump
```

Não use `>` para gravar o arquivo no PowerShell: versões antigas corrompem dados binários.

## Automatizar no Linux

Rode `crontab -e` e adicione as linhas abaixo, trocando o caminho. Elas fazem um backup por dia às 2h e apagam os que têm mais de 30 dias:

```cron
0 2 * * * /home/usuario/crm-lite/scripts/backup.sh >> /home/usuario/crm-backup.log 2>&1
30 2 * * * find /home/usuario/crm-lite/backups -name 'crm-lite-*.dump' -mtime +30 -delete
```

## Cuidados

- **Guarde uma cópia fora do computador.** Um backup no mesmo disco não ajuda se o disco queimar.
- **Proteja o arquivo.** Ele contém dados pessoais dos seus clientes e não é criptografado. Trate conforme a LGPD.
- **Teste a [restauração](restauracao.md).** Só dá para confiar em um backup que já foi restaurado.

O arquivo `.env`, se você criou um, não entra no backup. Guarde uma cópia dele também.
