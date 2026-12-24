# Instalação

Ao final deste guia o CRM Lite estará funcionando no seu computador, em `http://localhost:8080/app`. Não é preciso saber programar: você vai instalar dois programas e copiar alguns comandos.

## O que é preciso

- Um computador com Windows 10 ou 11, macOS ou Linux.
- Cerca de 2 GB de memória livre e 5 GB de disco.
- Internet durante a instalação. Depois de instalado, o CRM funciona sem ela.
- **Docker**, que executa o CRM em um ambiente isolado:
  - Windows e macOS: instale o [Docker Desktop](https://docs.docker.com/desktop/) e deixe-o aberto.
  - Linux: instale o [Docker Engine](https://docs.docker.com/engine/install/) com o plugin Compose.
- **Git**, que baixa o projeto: [git-scm.com](https://git-scm.com/downloads). No Windows, ele também traz o **Git Bash**, usado para restaurar backups.

Para conferir o Docker, abra o terminal (no Windows, o PowerShell) e digite:

```bash
docker compose version
```

Deve aparecer um número de versão, a partir de 2.20.

## Instalar

No terminal, rode um comando por vez. Eles criam a pasta `crm-lite`, com o sistema dentro:

```bash
git clone https://github.com/WandersonCaldas/crm-lite.git
cd crm-lite
docker compose up -d
```

Preferiu não usar o Git? Use **Code > Download ZIP** na [página do projeto](https://github.com/WandersonCaldas/crm-lite), extraia o arquivo, abra o terminal na pasta que contém o `docker-compose.yml` e rode só o último comando.

A primeira vez leva alguns minutos, porque o Docker baixa e monta tudo. Para acompanhar:

```bash
docker compose ps
```

Está pronto quando `app` e `db` aparecem como `healthy`. Se `app` ainda estiver em `starting`, espere alguns segundos e repita. O serviço `secrets` não aparece na lista: ele só cria a senha do banco e encerra.

Todos os comandos `docker compose` deste manual são executados dentro da pasta `crm-lite`. Ao abrir um terminal novo, volte a ela com `cd crm-lite` (no ZIP, a pasta se chama `crm-lite-main`).

## Primeiro acesso

1. Abra <http://localhost:8080/app> no navegador.
2. Informe o nome da empresa, seu nome, e-mail e uma senha com pelo menos 10 caracteres. Essa será a conta de **administrador**.
3. Se quiser conhecer o sistema antes, marque **Carregar dados de demonstração**. Clientes, vendas, agenda e vendedores serão fictícios. **Para uso real, deixe desmarcado.**
4. Clique em **Criar conta e começar**.

> Faça o primeiro acesso logo depois de instalar. Enquanto não existe administrador, quem abrir o endereço primeiro cria a conta.

Depois, em **Configurações** (no menu com as suas iniciais), complete os dados da empresa, cadastre a equipe e ajuste as etapas do funil.

### Sair da demonstração

Não há botão para remover só os dados fictícios. Para começar do zero, apague tudo, ligue de novo e refaça o primeiro acesso:

```bash
docker compose down -v
docker compose up -d
```

> **Atenção:** `down -v` apaga todos os dados do CRM, sem volta.

## Configuração

Tudo funciona sem configurar nada. Para mudar algo, copie o arquivo de exemplo e edite a cópia:

```bash
cp .env.example .env
```

Abra a cópia em um editor de texto: `notepad .env` no Windows, `open -e .env` no macOS ou `nano .env` no Linux.

| Opção | Padrão | Para que serve |
| --- | --- | --- |
| `CRMLITE_PORT` | `8080` | Porta do CRM. Mude se a 8080 já estiver em uso. |
| `CRMLITE_BIND` | `127.0.0.1` | Quem alcança o CRM: `127.0.0.1` só este computador, `0.0.0.0` toda a rede. |
| `CRMLITE_TIMEZONE` | `America/Sao_Paulo` | Fuso de "hoje", dos meses e dos relatórios. Exemplos: `America/Manaus`, `America/Rio_Branco`. |
| `CRMLITE_BEHIND_PROXY` | `false` | `true` quando há um proxy HTTPS na frente. |
| `CRMLITE_API_DOCS` | `false` | `true` abre a documentação da API em `/scalar`. |

Depois de editar, aplique com `docker compose up -d`.

## Parar, ligar e ver o que acontece

| Ação | Comando, dentro da pasta `crm-lite` |
| --- | --- |
| Parar (os dados ficam guardados) | `docker compose stop` |
| Ligar de novo | `docker compose start` |
| Ver a situação | `docker compose ps` |
| Ver as mensagens do sistema | `docker compose logs app` |

O CRM volta sozinho quando o Docker inicia, a não ser que você o tenha parado.

## Instalar como aplicativo

No próprio computador, em `http://localhost:8080/app`, ou em um endereço HTTPS:

- **Chrome e Edge no computador:** ícone de instalação na barra de endereço.
- **Android (Chrome):** menu > **Adicionar à tela inicial** ou **Instalar app**.
- **iPhone (Safari):** Compartilhar > **Adicionar à Tela de Início**.

Em celulares é preciso ter HTTPS. Veja [Produção](producao.md).

## Se algo der errado

| Sintoma | O que fazer |
| --- | --- |
| `port is already allocated` | Outro programa usa a porta. Defina `CRMLITE_PORT=8090` no `.env` (veja [Configuração](#configuração)), rode `docker compose up -d` e abra `http://localhost:8090/app`. |
| `Cannot connect to the Docker daemon` | O Docker não está aberto. Abra o Docker Desktop ou, no Linux, rode `sudo systemctl start docker`. |
| `permission denied` no Linux | Seu usuário não está no grupo do Docker. Veja o [guia oficial](https://docs.docker.com/engine/install/linux-postinstall/). |
| A página não abre | Rode `docker compose ps`. Se `app` não estiver `healthy`, veja `docker compose logs app`. |

Próximo passo: [aprender a usar](utilizacao.md) e [programar o backup](backup.md).
