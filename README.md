# CPPEM — Central de Gestão da Satisfação (NPS, CSAT e Estrelas)

Sistema interno para medir e gerir a satisfação dos clientes do **CPPEM Concursos** e do **Colégio CPPEM**.
Stack: **Next.js 14 (App Router) + Tailwind CSS + Supabase + Recharts**. Deploy na **Vercel**.

Cada unidade tem sua identidade visual aplicada automaticamente nas páginas públicas das pesquisas.

---

## O que o sistema faz

- Criação de pesquisas por produto/público/unidade (NPS, CSAT, estrelas ou mista).
- Link público único por pesquisa — o cliente responde **sem login**.
- Cálculo automático de **NPS**, **CSAT** e **média de estrelas**.
- Dashboard gerencial com KPIs, gráficos de evolução, distribuição e ranking de produtos.
- Área de **comentários** com destaque para risco/cancelamento, promotores e detratores.
- Exportação das respostas em **CSV**.
- CRUD de produtos e pesquisas pelo próprio painel (nada fixo no código).

### Regras de classificação
| Métrica | Promotor / Satisfeito | Neutro | Detrator / Insatisfeito |
|---|---|---|---|
| NPS (0–10) | 9–10 | 7–8 | 0–6 |
| Estrelas (1–5) | 5 | 4 | 1–3 |
| CSAT (1–5) | 4–5 | 3 | 1–2 |

`NPS = % Promotores − % Detratores` · `CSAT = % de satisfeitos`

---

## 1. Criar o projeto no Supabase

1. Acesse https://supabase.com e crie um projeto novo.
2. No menu lateral, abra **SQL Editor** e rode os arquivos **nesta ordem** (copie e cole o conteúdo de cada um e clique em *Run*):
   1. `supabase/schema.sql` — tabelas, enums, índices, RLS e trigger.
   2. `supabase/views.sql` — views de cálculo (NPS/CSAT/estrelas).
   3. `supabase/seed.sql` — dados de demonstração (opcional).
3. Para **remover os dados de demonstração** depois, rode no SQL Editor:
   ```sql
   delete from public.survey_responses where source = 'seed';
   ```

> As políticas de segurança (RLS) já permitem que o público **leia pesquisas ativas** e **envie respostas**, mas só usuários autenticados acessam o painel e os dados consolidados.

## 2. Criar o primeiro administrador

No Supabase: **Authentication → Users → Add user** → defina e-mail e senha.
Esse será o login do painel (`/admin/login`). A trigger cria o perfil automaticamente.

## 3. Pegar as chaves

Em **Project Settings → API**, copie:
- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` → `SUPABASE_SERVICE_ROLE_KEY` (secreta, só no servidor)

---

## 4. Rodar localmente

```bash
npm install
cp .env.local.example .env.local   # preencha com suas chaves
npm run dev
```

Acesse:
- Painel: http://localhost:3000/admin
- Pesquisa pública (exemplo do seed): http://localhost:3000/pesquisa/SLUG-DA-PESQUISA

O slug aparece na lista de pesquisas e no botão **Copiar link**.

---

## 5. Deploy na Vercel

1. Suba o projeto para um repositório no GitHub.
2. Em https://vercel.com → **New Project** → importe o repositório.
3. Em **Environment Variables**, adicione as três chaves do passo 3.
4. Deploy. A Vercel detecta Next.js automaticamente.

Depois do deploy, em **Supabase → Authentication → URL Configuration**, adicione a URL da Vercel em *Site URL* / *Redirect URLs*.

---

## Estrutura de pastas

```
src/
  app/
    pesquisa/[slug]/            → página pública da pesquisa + /obrigado
    admin/login/               → login
    admin/(dashboard)/         → painel protegido
      page.tsx                 → dashboard geral
      pesquisas/               → lista, nova, detalhe
      respostas/               → respostas + exportação CSV
      comentarios/             → comentários com destaques
      produtos/                → CRUD de produtos
      configuracoes/           → unidades, branding, conta
    api/export/                → geração do CSV
  components/  (survey, admin, dashboard, ui)
  lib/        (supabase, branding, metrics, utils)
  types/      (tipos do banco)
supabase/     (schema.sql, views.sql, seed.sql)
middleware.ts (protege /admin)
```

## Fluxo para criar uma pesquisa
1. Entre no painel → **Nova pesquisa**.
2. Escolha a unidade, o produto e o tipo.
3. Escreva as perguntas (NPS, estrelas, CSAT, comentário, múltipla escolha, sim/não).
4. Salve → copie o link público → envie aos clientes.
5. Acompanhe os resultados no Dashboard e em Comentários.

---

## Observações de segurança
- A `service_role key` **nunca** vai para o navegador — é usada apenas em rotas de servidor.
- O envio de respostas usa a `anon key` com RLS restrita (só permite inserir resposta e ler pesquisa ativa).
- Dados pessoais do respondente são **opcionais**: a pesquisa pode ser anônima.
