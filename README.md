# 🏆 UniRV Sports

Plataforma web para gerenciamento e acompanhamento dos jogos universitários da UniRV (Universidade de Rio Verde): atléticas, modalidades, inscrição de atletas, partidas com placar ao vivo e ranking olímpico.

O repositório é um monorepo com dois apps dentro de `apps/`:

- **`apps/api`**: API REST em NestJS + Prisma (MySQL)
- **`apps/web`**: front-end em Next.js

---

## 👥 Integrantes

- Daniel Carvalho
- Henrique Rondon
- João Victor Vieira
- Felipe Lopes

---

## 🛠️ Tecnologias Utilizadas

| Camada | Tecnologias |
|---|---|
| **Back-end** | Node.js, NestJS 11, TypeScript, Prisma ORM 6, MySQL 8, JWT (Passport), bcrypt, class-validator, @nestjs/throttler (rate limit), Server-Sent Events (placar ao vivo) |
| **Front-end** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| **Testes e qualidade** | Jest, ESLint, Prettier |
| **Infra** | Render (deploy), concurrently (API + Web em um terminal), Git/GitHub |

---

## Conceitos Fundamentais da Aplicação

### Variáveis de Ambiente (`.env`)
O arquivo `.env` armazena configurações sensíveis e específicas do ambiente de execução (como credenciais de banco de dados e portas do servidor) fora do controle de versão. Ele garante que senhas e strings de conexão não sejam expostas no repositório do Git.

### Migrations (Prisma ORM)
As **Migrations** são versionadores da estrutura do seu banco de dados. Cada alteração feita no arquivo `schema.prisma` (criação de tabelas, alteração de campos ou inclusão de restrições como `@unique`) gera um script SQL versionado na pasta `prisma/migrations`. 
* **Para que servem:** Garantem que todos os desenvolvedores da equipe e o servidor de produção tenham exatamente a mesma estrutura de tabelas, colunas e relacionamentos no MySQL.

---

## Pré-requisitos

Antes de iniciar, certifique-se de ter instalado em sua máquina:

* [Node.js](https://nodejs.org/) (v20.9 ou superior, exigido pelo Next.js 16)
* [MySQL](https://www.mysql.com/) 8 (ou MariaDB) rodando localmente
* [Git](https://git-scm.com/)

---

## Passo a Passo para Execução

### 1. Clonar o Repositório

```bash
git clone https://github.com/daniel-carvalho11/unirv-sports.git
cd unirv-sports
```

### 2. Primeira vez (instala tudo e prepara o banco)

```bash
cd apps
cp api/.env.example api/.env   # ajuste DATABASE_URL e JWT_SECRET
npm run setup                  # instala dependências, aplica migrations, gera o client e roda o seed
```

### 3. Dia a dia

```bash
cd apps
npm run dev    # aplica migrations pendentes, gera o Prisma Client e sobe API (3001) + Web (3000) juntos
```

`Ctrl+C` encerra os dois. Se um deles cair, o outro também é encerrado.

### Demonstração (cenário local)

```bash
cd apps
npm run demo           # recria o cenário de demonstração e sobe tudo
npm run demo:simular   # (outro terminal) simula lances no jogo ao vivo
```

Roteiro completo em [`DEMO.md`](DEMO.md).

### Scripts disponíveis (rodar dentro de `apps/`)

| Script | O que faz |
|---|---|
| `npm run dev` | Sobe API + Web no mesmo terminal (antes aplica migrations e gera o client) |
| `npm run setup` | Instalação completa + banco pronto com dados de teste |
| `npm run db:migrate` | `prisma migrate dev`: cria uma migration nova depois de alterar o `schema.prisma` |
| `npm run db:deploy` | `prisma migrate deploy`: aplica migrations pendentes (seguro, não apaga dados) |
| `npm run db:generate` | `prisma generate`: regenera o Prisma Client |
| `npm run db:status` | Mostra se há migrations pendentes |
| `npm run db:seed` | Popula o banco (zera placares e lances das partidas de teste) |
| `npm run db:studio` | Abre o Prisma Studio para ver e editar dados no navegador |
| `npm run db:reset` | ⚠️ **Apaga o banco inteiro**, reaplica as migrations e roda o seed |
| `npm run build` | Build de produção da API e do Web |
| `npm run test` | Testes da API |

Se a API não estiver em `http://localhost:3001`, defina `NEXT_PUBLIC_API_URL` em `apps/web/.env.local`.

---

## Usuários de Teste (criados pelo seed)

Senha de todos: `Unirv@2026`

| Perfil | E-mail | Atlética |
|---|---|---|
| ADMIN | admin@unirvsports.dev | — |
| REPRESENTATIVE | diretor.famerv@unirvsports.dev | FAMERV |
| ATHLETE | atleta.famerv@unirvsports.dev | FAMERV |
| ATHLETE | atleta2.famerv@unirvsports.dev | FAMERV |
| REPRESENTATIVE | diretor.grifo@unirvsports.dev | GRIFO |
| ATHLETE | atleta.grifo@unirvsports.dev | GRIFO |
| TABLE_OFFICIAL | mesario@unirvsports.dev | — |
| VISITOR (torcedor) | torcedor@unirvsports.dev | — |

**Mesa de controle (Oficial de Mesa):** entre como `mesario` → *Minhas Partidas* → *Abrir Mesa*. Inicie a partida, lance pontos, faltas e cartões e pause/retome o cronômetro. Com a home aberta em outra aba, o *Feed ao Vivo* atualiza na hora. Em vôlei e beach tennis, use *Fechar Set* ao fim de cada set. O seed já deixa CERBERUS x KROMUS em andamento, e rodar `npm run db:seed` de novo zera placares, lances e cronômetros.

**Fluxo de inscrição:** entre como `atleta2.famerv` → aba *Modalidades* → solicite inscrição (ou reenvie a recusada). Depois entre como `diretor.famerv` → *Aprovações Pendentes* → aprove. O `diretor.grifo` não enxerga nem consegue aprovar pedidos da FAMERV.

## Permissões da API

| Rota | Acesso |
|---|---|
| `GET /sports`, `/athletics`, `/matches`, `/tournaments`, `/olympic-ranking` | Público |
| `POST /auth/login` | Público, mas bloqueado enquanto `LOGIN_ENABLED` não for `true` (pré-lançamento) |
| `POST /users` (cadastro) | Público, só como `VISITOR` ou `ATHLETE` (diretor e mesário são promovidos pelo ADMIN) |
| `POST /registrations`, `GET /registrations/my-requests` | ATHLETE |
| `GET /registrations/pending`, `GET /registrations/athletics`, `PATCH /registrations/:id/status` | REPRESENTATIVE (só da própria atlética) |
| `GET /matches/live/stream` (placar ao vivo via Server-Sent Events) | Público |
| `GET /matches/officiating`, `POST /matches/:id/clock`, `/score`, `/events`, `/sets/close` | TABLE_OFFICIAL (só nas partidas em que está escalado) |
| Demais escritas e `GET /users` | ADMIN (tem acesso a tudo) |

## Produção (Render)

Enquanto o contador de lançamento não zerar, a plataforma só aceita **cadastros**: o login e todas as rotas autenticadas respondem 403.

**API** (`apps/api`), variáveis obrigatórias:

| Variável | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | String de conexão do MySQL |
| `JWT_SECRET` | Mínimo 32 caracteres: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CORS_ORIGIN` | URL pública do front (ex.: `https://unirv-sports-web.onrender.com`) |
| `LOGIN_ENABLED` | `false` até o lançamento, depois `true` |

Build: `npm ci --include=dev && npx prisma generate && npm run build && npx prisma migrate deploy && npx prisma db seed` · Start: `npm run start:prod`.
O `--include=dev` é necessário: com `NODE_ENV=production` o npm pula as devDependencies (Nest CLI, TypeScript, Prisma CLI, ts-node) e o build falha.
Com `NODE_ENV=production`, o seed cria só atléticas e modalidades (nunca os usuários de teste) e usa upsert, então pode rodar a cada deploy.

**Web** (`apps/web`): `NEXT_PUBLIC_API_URL` (URL da API), `NEXT_PUBLIC_LOGIN_ENABLED` (`false`/`true`) e `NEXT_PUBLIC_LAUNCH_DATE` (ex.: `2026-12-01T09:00:00-03:00`).
Variáveis `NEXT_PUBLIC_` são fixadas no build: ao mudar, faça um novo deploy do web.

**Para liberar o login no lançamento:** `LOGIN_ENABLED=true` na API e `NEXT_PUBLIC_LOGIN_ENABLED=true` no web (com redeploy).
