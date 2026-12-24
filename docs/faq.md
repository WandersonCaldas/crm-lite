# Perguntas frequentes

**É gratuito mesmo?**
Sim. A licença MIT permite usar, copiar e alterar, inclusive em empresas. Os custos possíveis são externos ao projeto: um servidor ou um domínio, se você quiser acesso pela internet.

**Quantos usuários posso ter?**
Não há limite no sistema.

**Posso usar para mais de uma empresa?**
Cada instalação atende uma empresa. Para outra, instale uma segunda cópia com `COMPOSE_PROJECT_NAME` e `CRMLITE_PORT` diferentes no `.env`.

**Funciona sem internet?**
Sim, depois de instalado, para quem está no mesmo computador ou rede. Sem alcançar o servidor, o CRM não mostra nem grava dados.

**Meus dados são enviados para alguém?**
Não. O CRM não tem telemetria nem se conecta a serviços externos. O botão de WhatsApp só abre a conversa no aplicativo quando você clica.

**Ele envia mensagens ou e-mails?**
Não. Os botões abrem o seu aplicativo de telefone, e-mail ou WhatsApp. Você registra a conversa no histórico.

**Os lembretes chegam com o CRM fechado?**
Não. Os avisos aparecem no sino e, se você permitir, como notificação do aparelho enquanto o CRM estiver aberto. As notificações exigem HTTPS ou o próprio computador da instalação.

**O que um vendedor consegue ver?**
Tudo o que a equipe cadastra: clientes, leads, vendas e agenda. Ele não gerencia usuários, dados da empresa nem etapas do funil, e só exclui registros dos quais é responsável.

**Esqueci minha senha. E agora?**
Um administrador define uma nova em **Configurações > Equipe**, no ícone de chave ao lado do seu nome. Se o único administrador perdeu a senha, use o comando no servidor, dentro da pasta `crm-lite`:

```bash
docker compose exec app dotnet CrmLite.Api.dll redefinir-senha seu@email.com.br
```

Ele mostra uma senha temporária. Entre com ela e troque em **Configurações > Seu perfil**.

**Minha conta diz que a senha está errada, mas tenho certeza de que está certa.**
Após 5 erros seguidos, a conta fica bloqueada por 15 minutos nos aparelhos em que você ainda não tinha entrado. A mensagem continua a mesma de propósito. Espere e tente de novo, ou use a redefinição acima.

**Como apago um usuário?**
Desative-o em **Configurações > Equipe**. Ele perde o acesso na hora, e o histórico continua identificado.

**Consigo importar minha planilha de clientes?**
Ainda não pela tela. Clientes e vendas podem ser exportados em CSV.

**O CSV abre certo no Excel?**
Sim. Ele usa ponto e vírgula e vírgula decimal, o padrão do Excel em português.

**Existe API?**
Sim, a mesma que a interface usa. Defina `CRMLITE_API_DOCS=true` no `.env`, rode `docker compose up -d` e abra <http://localhost:8080/scalar>.

**Como desinstalo?**
Faça um [backup](backup.md) se quiser guardar os dados. Depois, dentro da pasta `crm-lite`, rode os comandos abaixo e apague a pasta. O primeiro remove **todos os dados**, sem volta. O segundo remove o programa: troque `1.0.0` pela versão instalada, que aparece em `docker image ls crm-lite`.

```bash
docker compose down -v
docker image rm crm-lite:1.0.0
```
