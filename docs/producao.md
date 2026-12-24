# Produção

Por padrão, só o computador onde o CRM foi instalado consegue abri-lo. Este guia mostra como liberar o acesso para a equipe com segurança.

## Na internet, com HTTPS

É a forma indicada para usar no celular e fora do escritório. Você precisa de:

- um servidor (VPS) com Docker e as portas **80** e **443** livres e liberadas no firewall;
- um domínio, como `crm.suaempresa.com.br`, com um registro DNS do tipo **A** apontando para o IP do servidor.

1. [Instale o CRM](instalacao.md) no servidor e **faça o primeiro acesso antes de publicar**. Como a porta só responde no próprio servidor, abra um túnel a partir do seu computador e acesse <http://localhost:8080/app>:

   ```bash
   ssh -L 8080:127.0.0.1:8080 usuario@ip-do-servidor
   ```

2. No servidor, dentro da pasta `crm-lite`, rode `nano .env` e inclua as linhas abaixo com o seu domínio. Para salvar e sair, tecle `Ctrl` + `O`, **Enter** e `Ctrl` + `X`.

   ```ini
   CRMLITE_DOMAIN=crm.suaempresa.com.br
   COMPOSE_FILE=docker-compose.yml:docker-compose.https.yml
   ```

3. Aplique:

   ```bash
   docker compose up -d
   ```

O [Caddy](https://caddyserver.com) obtém e renova o certificado sozinho. Em instantes o CRM responde em `https://crm.suaempresa.com.br/app`. Se não responder, veja `docker compose logs caddy`: quase sempre é o DNS que ainda não aponta para o servidor ou a porta 80 fechada.

### Já tenho Nginx, Traefik ou outro proxy

Não use o arquivo `docker-compose.https.yml`. Defina `CRMLITE_BEHIND_PROXY=true` no `.env`, rode `docker compose up -d` e encaminhe o domínio para `127.0.0.1:8080`. O proxy precisa enviar `X-Forwarded-For` e `X-Forwarded-Proto`. Exemplo para Nginx:

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

> Ligue `CRMLITE_BEHIND_PROXY` só quando existir mesmo um proxy e a porta 8080 não estiver exposta. Caso contrário, alguém poderia falsificar o próprio endereço e driblar o limite de tentativas de login.

## Na rede local, sem HTTPS

Serve para um escritório com rede confiável. No `.env`:

```ini
CRMLITE_BIND=0.0.0.0
```

Rode `docker compose up -d` e acesse `http://IP-DO-COMPUTADOR:8080/app` nos outros aparelhos. Para descobrir o IP, use `ipconfig` no Windows, `hostname -I` no Linux ou os Ajustes de Rede no macOS. Se não abrir, libere a porta 8080 no firewall desse computador.

Limitações: as senhas trafegam sem criptografia dentro da rede, e o navegador não oferece a instalação como aplicativo nem as notificações no aparelho.

> Nunca use essa opção em um servidor com IP público. O Docker abre a porta mesmo quando o firewall `ufw` diz que ela está fechada.

## Lista de conferência

- [ ] Primeiro acesso feito e sem dados de demonstração.
- [ ] HTTPS funcionando.
- [ ] Cada pessoa com a própria conta, e só quem precisa como administrador.
- [ ] [Backup](backup.md) automático, com cópia fora do servidor.
- [ ] [Restauração](restauracao.md) testada pelo menos uma vez.
- [ ] Sistema operacional e Docker com atualizações em dia.

## Onde ficam os dados

| Volume do Docker | Conteúdo |
| --- | --- |
| `crmlite_db` | Banco de dados, com tudo o que você cadastra |
| `crmlite_keys` | Chaves que protegem as sessões. Se perdidas, todos precisam entrar de novo |
| `crmlite_secrets` | Senha do banco, gerada na instalação |
| `crmlite_caddy` | Certificados HTTPS, quando usados |

O banco não tem porta aberta: só o CRM o alcança, por uma rede interna.
