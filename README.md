# API de Agenda de Contatos

API REST para gerenciamento de contatos com autenticação JWT e autorização por papéis (roles), desenvolvida com NestJS, Prisma e PostgreSQL.

## Tecnologias

- **NestJS** — Framework Node.js com arquitetura modular
- **Prisma 7** — ORM com tipagem TypeScript
- **PostgreSQL** — Banco de dados relacional (via Docker)
- **Docker** — Container do banco de dados
- **JWT** — Autenticação stateless
- **bcryptjs** — Hash de senhas
- **class-validator** — Validação de dados

## Pré-requisitos

- Node.js 18+
- Docker Desktop instalado e rodando
- npm ou yarn

## Instalação

```bash
# Clonar o repositório
git clone <url-do-repositorio>
cd API-Contatos-Nest-Prisma

# Instalar dependências
npm install
```

## Variáveis de Ambiente

Copie o arquivo de exemplo e preencha com os seus valores:

```bash
cp .env.example .env
```

| Variável | Descrição | Exemplo |
|----------|-----------|---------|
| `DATABASE_URL` | String de conexão com o PostgreSQL. Se estiver usando o Docker deste projeto, não precisa alterar nada. | `postgresql://postgres:postgres123@localhost:5434/agenda_contatos?schema=public` |
| `JWT_SECRET` | Chave secreta usada para assinar os tokens JWT. Pode ser qualquer texto longo e aleatório. Em produção, use uma chave forte gerada aleatoriamente. | `minha_chave_super_secreta_123` |

> Se estiver usando o Docker deste projeto, o `DATABASE_URL` já está configurado corretamente no `.env.example` — basta copiar o arquivo.

## Banco de Dados

O banco PostgreSQL roda em um container Docker — não é necessário instalar o PostgreSQL manualmente.

```bash
# Subir o container do banco
docker compose up -d

# Aplicar as migrations (cria as tabelas automaticamente)
npx prisma migrate deploy

# Gerar o client TypeScript
npx prisma generate

# (Opcional) Popular o banco com dados de exemplo
npx prisma db seed
```

> As migrations já estão incluídas no repositório em `prisma/migrations/`. O comando `migrate deploy` as aplica no banco sem precisar escrever nenhum SQL manualmente.

### Dados do seed

O seed cria os seguintes dados de exemplo (todos com senha `123456`):

| Usuário | Role | Contatos |
|---------|------|----------|
| admin@email.com | ADMIN | 3 |
| maria@email.com | USER | 2 |
| joao@email.com | USER | 1 |

O banco ficará disponível em `localhost:5434` com as credenciais definidas no `docker-compose.yml`.

### Comandos úteis do Docker

```bash
# Parar o banco
docker compose down

# Ver logs do banco
docker compose logs postgres

# Acessar o banco via terminal
docker exec -it agenda_contatos_db psql -U postgres -d agenda_contatos
```

## Executando o projeto

```bash
# Desenvolvimento (com hot reload)
npm run start:dev

# Produção
npm run build
npm run start:prod
```

A API estará disponível em `http://localhost:3000`.

## Endpoints

### Usuários (público)

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/users` | Criar usuário |
| GET | `/users` | Listar usuários |
| GET | `/users/:id` | Buscar usuário por ID |
| PATCH | `/users/:id` | Atualizar usuário |
| DELETE | `/users/:id` | Remover usuário |

### Autenticação (público)

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/auth/login` | Login — retorna o JWT |

### Contatos (requer JWT)

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/contacts` | Criar contato |
| GET | `/contacts` | Listar contatos |
| GET | `/contacts/:id` | Buscar contato por ID |
| PATCH | `/contacts/:id` | Atualizar contato |
| DELETE | `/contacts/:id` | Remover contato |

## Autenticação

Após o login, inclua o token em todas as requisições a `/contacts`:

```
Authorization: Bearer <token>
```

## Regras de Negócio

- Email do usuário deve ser único
- Senha mínima de 6 caracteres (armazenada em hash bcrypt)
- Contato deve ter ao menos nome e uma forma de contato (email ou telefone)
- Usuário **ADMIN** visualiza e gerencia todos os contatos
- Usuário **USER** visualiza e gerencia apenas os próprios contatos
- Token JWT expira em 8 horas

## Estrutura do Projeto

```
src/
├── main.ts
├── app.module.ts
├── prisma/          # Conexão com o banco
├── users/           # CRUD de usuários
├── auth/            # Login, JWT, Guards
└── contacts/        # CRUD de contatos
```

## Documentação

- [`DOCUMENTACAO.md`](./DOCUMENTACAO.md) — Documentação detalhada do desenvolvimento
- [`TUTORIAL-TESTES.md`](./TUTORIAL-TESTES.md) — Tutorial passo a passo para testar a API
