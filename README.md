# Escala de Porteiros

Aplicativo web instalável no celular (PWA), 100% gratuito, que:

- gera automaticamente a escala mensal de porteiros (um homem e uma mulher por culto/ensaio);
- permite ao administrador revisar, editar e publicar a escala;
- abre o WhatsApp com a escala de cada porteiro já escrita (o administrador só toca em enviar);
- manda lembrete automático um dia antes por notificação push no celular.

## Custos

Tudo roda nos planos gratuitos: Vercel (Hobby), Supabase (Free) e Web Push. O envio pelo WhatsApp usa links `wa.me`, sem a API paga da Meta.

## Regras da escala

- Cultos: quinta à noite, domingo de manhã e domingo à noite. Ensaio no primeiro domingo do mês.
- Cada culto/ensaio tem um homem e uma mulher.
- No ensaio, a mulher é sempre a Eduarda (configurável na tabela `config`, chave `mulher_ensaio`).
- Marcio e Gercilio só servem aos domingos (campo "Só domingo" na tela de porteiros).
- Gercilio e Silvia ficam juntos sempre que possível (tabela `config`, chave `pares_preferenciais`).
- Ninguém é escalado duas vezes no mesmo dia; o gerador equilibra a quantidade de escalas.

## Rodando localmente

```powershell
npm install
Copy-Item .env.example .env.local   # preencha as variáveis
npm run dev                         # http://localhost:3000
npm test                            # testes do gerador de escala
```

Para testar notificações push localmente use `npx next dev --experimental-https`.

## Passo a passo de configuração

### 1. Supabase (banco de dados e login)

1. Crie um projeto gratuito em [supabase.com](https://supabase.com) (região São Paulo).
2. Em **SQL Editor**, cole e execute o conteúdo de `supabase/migrations/0001_init.sql`. Isso cria as tabelas e cadastra os 9 porteiros.
3. Em **Authentication > Users**, clique em **Add user** e crie o usuário do administrador (marque "Auto Confirm User").
4. Em **Authentication > Sign In / Providers**, desative "Allow new users to sign up".
5. Em **Project Settings > API**, copie:
   - Project URL -> `NEXT_PUBLIC_SUPABASE_URL`
   - anon / publishable key -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - service_role / secret key -> `SUPABASE_SERVICE_ROLE_KEY` (nunca compartilhe essa chave)
6. Coloque o e-mail do administrador em `ADMIN_EMAILS`.

### 2. Notificações push (chaves VAPID)

```powershell
npx web-push generate-vapid-keys
```

- Public Key -> `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
- Private Key -> `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` = `mailto:` + e-mail de contato

### 3. Deploy na Vercel

1. Envie o projeto para um repositório Git (GitHub, por exemplo).
2. Em [vercel.com](https://vercel.com), importe o repositório.
3. Em **Settings > Environment Variables**, cadastre todas as variáveis do `.env.example`:
   - `NEXT_PUBLIC_APP_URL` = endereço final do app (ex.: `https://escala-porteiros.vercel.app`)
   - `CRON_SECRET` = um texto longo e aleatório (a Vercel envia esse valor automaticamente ao cron)
4. Faça o deploy. O arquivo `vercel.json` agenda o cron `/api/cron/lembretes` todo dia às 21h UTC (18h de Brasília).

## Uso no dia a dia

**Administrador**

1. Acesse `/login` e entre.
2. Em **Porteiros**, cadastre o WhatsApp de cada um (com DDD).
3. Em **Escala**, escolha o mês e clique em **Gerar escala automaticamente**.
4. Revise. Troque nomes nas listas se precisar e clique em **Salvar alterações**. Linhas em amarelo indicam regra quebrada.
5. Clique em **Publicar escala**.
6. Em **Enviar pelo WhatsApp**:
   - **Enviar tabela completa**: abre o WhatsApp para você escolher o grupo dos porteiros.
   - **Enviar** ao lado de cada nome: abre a conversa com o porteiro e a escala dele já escrita.

**Porteiro**

1. Abra o link recebido no WhatsApp (página `/escala`).
2. Instale o app na tela inicial:
   - Android (Chrome): menu > "Adicionar à tela inicial" / "Instalar app".
   - iPhone (Safari, iOS 16.4+): Compartilhar > "Adicionar à Tela de Início", e abra pelo ícone.
3. Escolha seu nome e toque em **Ativar notificações**.

Um dia antes de cada escala, às 18h, o porteiro recebe o lembrete por notificação push.

## Estrutura

| Caminho | Conteúdo |
| --- | --- |
| `lib/escala/gerar.ts` | Algoritmo de geração da escala (com testes em `gerar.test.ts`) |
| `lib/escala/datas.ts` | Datas dos cultos, fuso de Brasília, formatação |
| `lib/dados.ts` | Acesso ao Supabase |
| `lib/mensagens.ts` | Textos e links do WhatsApp |
| `lib/push.ts` | Envio de notificações push |
| `lib/lembretes.ts` | Lembretes do dia seguinte |
| `app/admin/*` | Telas do administrador |
| `app/escala/*` | Página pública e ativação de notificações |
| `app/api/cron/lembretes` | Cron diário de lembretes |
| `public/sw.js` | Service worker (recebe as notificações) |
| `supabase/migrations/0001_init.sql` | Tabelas e porteiros iniciais |
