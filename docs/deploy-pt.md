# Como publicar o WorkFlow Desk

Guia para colocar o app no ar com os planos gratuitos do Supabase (banco e login) e da Vercel (site).

Escrevi este guia sem abrir os painéis. Os itens com **(confirmar no painel)** podem ter outro nome
ou estar em outro lugar.

## Antes de começar: decida sobre o e-mail

O e-mail que vem com o Supabase só envia para **membros do seu projeto**, e no máximo **2 mensagens
por hora**
([documentação](https://supabase.com/docs/guides/auth/auth-smtp)). Com a confirmação de e-mail
ligada, um desconhecido não consegue terminar o cadastro. A demo não depende de e-mail e funciona
para todos.

| Opção | O que acontece |
| --- | --- |
| **A. Confirmação ligada, sem serviço de e-mail** (recomendada para começar) | Você testa com o e-mail da sua conta do Supabase. Os visitantes usam a demo. |
| **B. Confirmação ligada, com serviço de e-mail próprio (SMTP)** | Qualquer pessoa se cadastra. Exige conta em um serviço como Resend ou Brevo e, em geral, um domínio seu. |
| **C. Confirmação desligada** | Qualquer pessoa se cadastra, até com um e-mail que não é dela. |

Dá para começar na A e passar para a B depois, sem mudar o código. O passo a passo da B está em
[Para depois: e-mail de confirmação](#para-depois-e-mail-de-confirmação).

## 1. Supabase

### Criar o projeto

1. Entre em <https://supabase.com/dashboard> e clique em **New project**.
2. Escolha um nome, como `workflow-desk`, e o plano **Free**.
3. Gere a senha do banco e guarde no seu gerenciador de senhas. O passo do terminal pede essa senha.
4. Em **Region**, escolha **East US (North Virginia)**. Se a tela só mostrar regiões gerais, escolha
   **Americas**. O site na Vercel fica por padrão em Washington, D.C., e app e banco próximos respondem
   mais rápido.
5. Confira as opções de segurança, se aparecerem:

   | Opção | O que marcar |
   | --- | --- |
   | **Enable Data API** | **Ligada.** O app lê e grava os dados por ela. |
   | **Grant API access to new tables automatically** | Tanto faz. As migrações dão só as permissões que o app usa. |
   | **Enable RLS on new tables automatically** | Tanto faz. As migrações ligam a proteção em cada tabela. |

6. Crie e espere alguns minutos.

### Copiar os dois valores

Em **Project Settings**, na parte de **API Keys** (confirmar no painel), copie:

- a **Project URL**, como `https://abcd1234.supabase.co`;
- a **Publishable key**, que começa com `sb_publishable_`.

Não copie a *secret key*. O app não precisa dela.

### Enviar as tabelas

No terminal, um comando por vez:

```bash
cd ~/Projetos/workflow-desk
```

```bash
supabase login
```

Troque `SEU-PROJETO` pelo código que aparece na Project URL (no exemplo, `abcd1234`):

```bash
supabase link --project-ref SEU-PROJETO
```

Veja o que será enviado, sem mudar nada:

```bash
supabase db push --remote --dry-run
```

Devem aparecer os arquivos da pasta `supabase/migrations`. Se estiver certo, envie:

```bash
supabase db push --remote
```

> **Não esqueça o `--remote`.** Sem ele, o comando age só no banco do seu Mac.
>
> **Nunca use `--include-seed` nem rode o `supabase/seed.sql` no projeto da nuvem.** Ele cria contas
> com uma senha pública.

### Conferir a limpeza da demo

Uma tarefa apaga, de hora em hora, as demos com mais de 24 horas. No **SQL Editor**, rode:

```sql
select jobname, schedule, active from cron.job;
```

Deve aparecer `delete-expired-demos`, com `active` verdadeiro. Se o envio reclamar do `pg_cron`,
ative a extensão em **Integrations > Cron** e rode `supabase db push --remote` de novo.

### Configurar o login

No menu **Authentication**:

1. **Sign In / Providers** (confirmar no painel):
   - ligue **Allow anonymous sign-ins**, que a demo usa;
   - em **Email**, ligue **Confirm email** (opções A e B);
   - em **Email**, ponha **8** no tamanho mínimo da senha.
2. **Emails**: **pule este passo por enquanto.** No plano gratuito, o painel não deixa editar o modelo
   do e-mail sem um serviço de envio ("Set up custom SMTP to edit templates"). O modelo padrão funciona
   com o app. Veja [Para depois: e-mail de confirmação](#para-depois-e-mail-de-confirmação).
3. **Rate Limits**: aumente o limite de **anonymous sign-ins**, por exemplo para 100 por hora. O padrão
   é 30 por hora para cada endereço IP. Quem chama o Supabase é o servidor do site, então os
   visitantes tendem a dividir o mesmo limite.
4. **URL Configuration**: fica para depois da Vercel, quando você souber o endereço do site.

## 2. Vercel

1. Entre em <https://vercel.com> com **Continue with GitHub**.
2. Clique em **Add New > Project** e importe `workflow-desk`. Se ele não aparecer, dê à Vercel acesso
   a esse repositório.
3. Em **Environment Variables**, crie:

   | Nome | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | a Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | a Publishable key |
   | `NEXT_PUBLIC_SITE_URL` | o endereço do site, sem barra no fim. Se ainda não souber, deixe para o passo 5 |

4. Clique em **Deploy** e espere terminar.
5. Copie o endereço final, como `https://workflow-desk.vercel.app`. Se ele for diferente do que você
   pôs em `NEXT_PUBLIC_SITE_URL`, corrija em **Settings > Environment Variables** e faça um
   **Redeploy**. As variáveis só valem para publicações novas.

### Voltar ao Supabase

Em **Authentication > URL Configuration**:

- **Site URL**: o endereço final, sem barra no fim. O link do e-mail de confirmação usa esse valor.
- **Redirect URLs**: adicione `https://SEU-ENDERECO/login` e `https://SEU-ENDERECO/auth/confirm`. Sem o
  primeiro, o link do e-mail padrão não volta para a tela certa.

## 3. Conferir

- [ ] A página inicial abre.
- [ ] **Try the demo** abre o dashboard com dados.
- [ ] Em outro navegador ou janela anônima, a demo é outra: um cliente criado em uma não aparece na
      outra.
- [ ] O cadastro com o e-mail da sua conta do Supabase mostra "Check your email".
- [ ] O link do e-mail confirma a conta e abre o dashboard. Se você abrir o link em outro navegador, ele
      mostra a tela de entrada: entre com o e-mail e a senha.
- [ ] Sair e entrar de novo funciona.
- [ ] Abrir `/clients` sem login leva à tela de entrada.
- [ ] Os cabeçalhos de segurança aparecem:

```bash
curl -sI https://SEU-ENDERECO | grep -iE "content-security|x-frame|x-content-type|referrer|permissions"
```

## Para depois: e-mail de confirmação

**Você não precisa fazer nada disto agora.** O app e a demo funcionam sem este passo.

**O que é.** Quando alguém cria uma conta, recebe um e-mail com um link. Clicar nele prova que o endereço
é mesmo da pessoa.

**Por que pulamos.** O e-mail gratuito do Supabase só chega a quem é membro do seu projeto (hoje, você), no
máximo 2 por hora. E o painel só deixa mudar o texto do e-mail depois que você liga um serviço de envio.

**Quando você vai precisar.** Só se quiser que qualquer pessoa crie conta no site. Quem clica em
"Try the demo" não recebe e-mail nenhum.

**O que fazer nesse dia:**

1. Crie uma conta gratuita no [Resend](https://resend.com) ou no [Brevo](https://www.brevo.com). São
   serviços que enviam e-mails por você. Em geral eles pedem um domínio seu (confirmar no site).
2. No serviço, procure os dados de **SMTP**: servidor, porta, usuário e senha. São o "endereço" e a
   "chave" que o Supabase usa para enviar por ele.
3. No Supabase, abra **Authentication > Emails > SMTP Settings** (confirmar no painel), ligue o SMTP
   próprio e cole esses dados.
4. Na mesma área, abra o modelo **Confirm signup**. No assunto, ponha
   `Confirm your email for WorkFlow Desk`. No corpo, apague o que estiver lá e cole todo o conteúdo do
   arquivo [`supabase/templates/confirmation.html`](../supabase/templates/confirmation.html).
5. Em **Authentication > Rate Limits**, confira quantos e-mails por hora podem sair.
6. Teste: crie uma conta com um e-mail que não seja o do Supabase. O link deve abrir uma página com o
   botão **Confirm my email**, e o clique abre o dashboard.

## Bom saber

- **O projeto gratuito pode pausar.** O Supabase pausa projetos com pouca atividade em 7 dias e avisa
  por e-mail antes. Alguns acessos por dia costumam bastar para evitar. Se pausar, abra o projeto no
  painel e clique em **Resume project**. Só o plano pago garante que não pause
  ([documentação](https://supabase.com/docs/guides/platform/free-project-pausing)).
- **Uso comercial.** O plano gratuito da Vercel (Hobby) não permite uso com fins de ganho financeiro.
  Na [comunidade da Vercel](https://community.vercel.com/t/question-on-fair-use-and-hobby-plan-suitability-for-demo-commercial-websites-in-portfolio/1769),
  uma pessoa da equipe respondeu que mostrar algo que você criou é um uso comum desse plano e que sites
  de demonstração que não geram dinheiro em geral são aceitos. Se você **cobrar pelo app** ou usá-lo no
  trabalho de um cliente, isso muda: passe antes para um plano pago.
- **Upwork.** A [ajuda do Upwork](https://support.upwork.com/hc/en-us/articles/360016144974) diz que
  alguns domínios `.app` não são aceitos como link de portfólio. Isso pode incluir o endereço gratuito
  `*.vercel.app`; não foi testado. Um domínio próprio é opcional, e a Vercel permite adicionar depois.
  Se adicionar, atualize `NEXT_PUBLIC_SITE_URL`, a Site URL e as Redirect URLs.
- **Abuso da demo.** Cada clique em "Try the demo" cria dados por 24 horas. Se alguém exagerar, dá para
  desligar os logins anônimos no painel ou, mais tarde, adicionar um CAPTCHA, que exige mudar o código.
- **Atualizações.** Cada push na `main` publica o site de novo. Mudanças no banco não vão junto: rode
  `supabase db push --remote` quando houver arquivo novo em `supabase/migrations`.
