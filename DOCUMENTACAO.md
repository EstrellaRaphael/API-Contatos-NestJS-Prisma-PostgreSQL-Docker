# Documentação de Desenvolvimento — API de Agenda de Contatos

## Sumário

1. [Visão Geral do Projeto](#1-visão-geral-do-projeto)
2. [Tecnologias Utilizadas](#2-tecnologias-utilizadas)
3. [Infraestrutura com Docker](#3-infraestrutura-com-docker)
4. [Arquitetura do Projeto](#4-arquitetura-do-projeto)
5. [Banco de Dados](#5-banco-de-dados)
6. [Módulo Prisma](#6-módulo-prisma)
7. [Módulo de Usuários](#7-módulo-de-usuários)
8. [Módulo de Autenticação](#8-módulo-de-autenticação)
9. [Módulo de Contatos](#9-módulo-de-contatos)
10. [Validação de Dados](#10-validação-de-dados)
11. [Segurança](#11-segurança)
12. [Fluxo Completo de uma Requisição](#12-fluxo-completo-de-uma-requisição)
13. [Decisões Técnicas](#13-decisões-técnicas)

---

## 1. Visão Geral do Projeto

A **API de Agenda de Contatos** é uma aplicação back-end que permite gerenciar contatos de forma segura. O sistema possui autenticação, autorização por papéis (roles) e operações completas de CRUD (Create, Read, Update, Delete).

### O que a API permite fazer

- **Cadastrar usuários** com nome, email e senha
- **Fazer login** e receber um token de acesso (JWT)
- **Criar, listar, editar e deletar contatos** — mas apenas se estiver autenticado
- **Administradores** podem ver e gerenciar todos os contatos de todos os usuários
- **Usuários comuns** só enxergam e gerenciam os próprios contatos

### Regras de negócio implementadas

- O email do usuário deve ser único no sistema
- A senha nunca é armazenada em texto puro — sempre em formato de hash criptográfico
- Um contato deve ter ao menos um nome e uma forma de contato (email ou telefone)
- Rotas de contatos são protegidas: sem token válido, a requisição é rejeitada
- Um contato pode ter múltiplos telefones com etiquetas (ex: "celular", "trabalho")

---

## 2. Tecnologias Utilizadas

### Node.js
É o ambiente de execução que permite rodar JavaScript no servidor. Todo o projeto é executado sobre o Node.js.

### NestJS
Framework Node.js que impõe uma estrutura organizada ao projeto, baseada em **módulos**, **controllers** e **services**. É fortemente inspirado no Angular e usa TypeScript por padrão.

> **Por que NestJS e não Express puro?**
> O Express é mais simples, mas não impõe estrutura. Em projetos maiores, isso resulta em código desorganizado. O NestJS resolve isso com sua arquitetura modular — cada funcionalidade vive em seu próprio módulo, com responsabilidades bem definidas.

### TypeScript
É JavaScript com tipagem estática. Significa que definimos os tipos de cada variável, parâmetro e retorno de função. Isso evita uma classe enorme de bugs em tempo de desenvolvimento, antes de o código rodar.

### Prisma ORM
Ferramenta que faz a ponte entre o código TypeScript e o banco de dados. Em vez de escrever SQL manualmente, descrevemos os modelos de dados em um arquivo de schema e o Prisma:
- Gera o banco de dados (via migrations)
- Gera um cliente TypeScript com autocompletar para todas as queries

### Docker
Plataforma de containerização que permite empacotar aplicações e suas dependências em containers isolados. Neste projeto, o Docker é usado exclusivamente para rodar o PostgreSQL — eliminando a necessidade de instalar o banco de dados manualmente no sistema operacional.

### PostgreSQL
Banco de dados relacional open-source, robusto e amplamente usado em produção. Armazena os dados de forma estruturada em tabelas com relacionamentos. Neste projeto roda dentro de um container Docker.

### JWT (JSON Web Token)
Padrão para autenticação stateless. Após o login, o servidor gera um token assinado digitalmente que o cliente envia em cada requisição. O servidor valida a assinatura sem precisar consultar o banco — o que torna a autenticação muito eficiente.

### bcryptjs
Biblioteca para gerar hashes de senha. Um hash é uma transformação unidirecional — é impossível descobrir a senha original a partir do hash. Isso garante que, mesmo que o banco vaze, as senhas dos usuários estejam protegidas.

### class-validator e class-transformer
Bibliotecas para validar os dados que chegam nas requisições. Usando decorators como `@IsEmail()` e `@IsNotEmpty()`, definimos as regras de validação diretamente nas classes DTO.

---

## 3. Infraestrutura com Docker

### O que é Docker e por que usamos

Docker é uma plataforma que permite rodar aplicações dentro de **containers** — ambientes isolados e padronizados que funcionam da mesma forma em qualquer máquina. É diferente de uma máquina virtual: containers são leves, iniciam em segundos e compartilham o sistema operacional do host.

**O problema que o Docker resolve neste projeto:**

Sem Docker, cada desenvolvedor precisaria instalar o PostgreSQL manualmente, configurar senha, usuário, porta e banco de dados. Qualquer diferença nessa configuração pode causar erros difíceis de diagnosticar. Com Docker, toda a configuração fica em um único arquivo e qualquer pessoa pode subir o banco com um único comando.

### O arquivo docker-compose.yml

```yaml
services:
  postgres:
    image: postgres:16
    container_name: agenda_contatos_db
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres123
      POSTGRES_DB: agenda_contatos
    ports:
      - "5434:5432"
    volumes:
      - agenda_contatos_data:/var/lib/postgresql/data

volumes:
  agenda_contatos_data:
```

**Explicação de cada campo:**

| Campo | Valor | O que faz |
|-------|-------|-----------|
| `image` | `postgres:16` | Usa a imagem oficial do PostgreSQL versão 16, baixada automaticamente do Docker Hub |
| `container_name` | `agenda_contatos_db` | Nome do container para identificação fácil |
| `restart` | `unless-stopped` | Reinicia o container automaticamente se ele travar, mas respeita um `docker compose down` manual |
| `POSTGRES_USER` | `postgres` | Cria o usuário administrador do banco |
| `POSTGRES_PASSWORD` | `postgres123` | Define a senha desse usuário |
| `POSTGRES_DB` | `agenda_contatos` | Cria o banco de dados automaticamente na primeira inicialização |
| `ports` | `"5434:5432"` | Mapeia a porta 5434 do seu computador para a porta 5432 dentro do container. Formato: `porta_host:porta_container` |
| `volumes` | `agenda_contatos_data` | Salva os dados do banco em um volume persistente gerenciado pelo Docker |

### Por que a porta é 5434 e não 5432?

A porta padrão do PostgreSQL é 5432. Neste ambiente, havia instalações locais do PostgreSQL (versões 16 e 18) já ocupando as portas 5432 e 5433. Para evitar conflito, o container Docker foi mapeado para a porta **5434** no host, embora internamente o PostgreSQL continue usando a 5432 padrão.

### Volumes — como os dados são persistidos

Sem um volume, todos os dados do banco seriam perdidos ao derrubar o container (`docker compose down`). Com o volume `agenda_contatos_data`, os dados são armazenados em uma área gerenciada pelo Docker no sistema de arquivos do host e sobrevivem a reinicializações do container.

```
docker compose down        → para o container, mas os dados permanecem no volume
docker compose down -v     → para o container E apaga o volume (dados perdidos)
docker compose up -d       → sobe o container novamente com os dados anteriores
```

### Comandos do dia a dia

```bash
# Subir o banco em segundo plano
docker compose up -d

# Ver o status do container
docker ps

# Ver os logs do PostgreSQL em tempo real
docker compose logs -f postgres

# Parar o banco
docker compose down

# Acessar o banco pelo terminal (útil para depuração)
docker exec -it agenda_contatos_db psql -U postgres -d agenda_contatos

# Apagar tudo (container + dados)
docker compose down -v
```

### Comparação: com e sem Docker

| Situação | Sem Docker | Com Docker |
|----------|-----------|------------|
| Instalar o banco | Processo manual de 15-30 min | `docker compose up -d` |
| Configurar usuário/senha | Editar pg_hba.conf, reiniciar serviço | Definido no docker-compose.yml |
| Compartilhar configuração | "Usa a senha X na porta Y..." | Um arquivo commitado no repositório |
| Resetar o banco | Deletar dados manualmente | `docker compose down -v && docker compose up -d` |
| Conflito de versões | Comum ao ter múltiplos projetos | Cada projeto usa sua própria imagem isolada |

---

## 4. Arquitetura do Projeto

O NestJS organiza o código em **módulos**. Cada módulo é responsável por uma fatia da aplicação.

```
src/
├── main.ts                  → Ponto de entrada da aplicação
├── app.module.ts            → Módulo raiz — registra todos os outros módulos
│
├── prisma/
│   ├── prisma.module.ts     → Módulo global de acesso ao banco
│   └── prisma.service.ts    → Service que encapsula o PrismaClient
│
├── users/
│   ├── users.module.ts      → Módulo de usuários
│   ├── users.controller.ts  → Recebe requisições HTTP de /users
│   ├── users.service.ts     → Lógica de negócio dos usuários
│   ├── dto/
│   │   ├── create-user.dto.ts  → Valida dados de criação
│   │   └── update-user.dto.ts  → Valida dados de atualização
│   └── entities/
│       └── user.entity.ts      → Representação da entidade (não usada com Prisma)
│
├── auth/
│   ├── auth.module.ts       → Módulo de autenticação
│   ├── auth.controller.ts   → Recebe requisições de /auth
│   ├── auth.service.ts      → Lógica de login e geração de token
│   ├── jwt.strategy.ts      → Define como validar o token JWT
│   ├── dto/
│   │   └── login.dto.ts     → Valida dados de login
│   ├── guards/
│   │   ├── jwt-auth.guard.ts   → Bloqueia rotas sem token
│   │   └── roles.guard.ts      → Bloqueia rotas por role
│   └── decorators/
│       ├── roles.decorator.ts        → @Roles(Role.ADMIN)
│       └── current-user.decorator.ts → @CurrentUser()
│
└── contacts/
    ├── contacts.module.ts      → Módulo de contatos
    ├── contacts.controller.ts  → Recebe requisições de /contacts
    ├── contacts.service.ts     → Lógica de negócio dos contatos
    └── dto/
        ├── create-contact.dto.ts  → Valida dados de criação
        └── update-contact.dto.ts  → Valida dados de atualização
```

### O padrão Module → Controller → Service

Esse é o padrão central do NestJS. Funciona assim:

```
Requisição HTTP
      ↓
  Controller        ← Recebe a requisição, extrai os dados, chama o Service
      ↓
   Service          ← Contém a lógica de negócio, acessa o banco via Prisma
      ↓
 PrismaService      ← Executa a query no banco de dados
      ↓
  PostgreSQL        ← Armazena/retorna os dados
      ↓
  Controller        ← Recebe o resultado do Service e retorna ao cliente
      ↓
 Resposta HTTP
```

**Por que separar Controller e Service?**
O Controller não deve conter lógica de negócio — ele só orquestra. Isso permite reutilizar o Service em outros contextos (outros controllers, testes, etc.) sem duplicar código.

---

## 4. Banco de Dados

### Schema Prisma

O schema é o arquivo central do Prisma. Nele definimos os modelos (tabelas), campos, tipos e relacionamentos.

```prisma
// prisma/schema.prisma

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
}

datasource db {
  provider = "postgresql"
}

enum Role {
  ADMIN
  USER
}

model User {
  id        Int       @id @default(autoincrement())
  name      String
  email     String    @unique
  password  String
  role      Role      @default(USER)
  contacts  Contact[]
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
}

model Contact {
  id        Int      @id @default(autoincrement())
  name      String
  email     String?
  address   String?
  notes     String?
  phones    Phone[]
  userId    Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Phone {
  id        Int     @id @default(autoincrement())
  number    String
  label     String?
  contactId Int
  contact   Contact @relation(fields: [contactId], references: [id], onDelete: Cascade)
}
```

### Explicação do Schema

**Enum Role**
Define os papéis possíveis de um usuário. Ao invés de salvar strings livres no banco (o que seria propenso a erros), usamos um enum — o banco só aceita os valores `ADMIN` ou `USER`.

**Model User**
- `@id @default(autoincrement())` → chave primária auto-incrementada
- `@unique` no email → o banco garante que não existirão dois usuários com o mesmo email
- `role @default(USER)` → se não informar o role, o usuário é criado como USER
- `contacts Contact[]` → relação: um usuário tem muitos contatos
- `@default(now())` → data preenchida automaticamente na criação
- `@updatedAt` → atualizado automaticamente pelo Prisma a cada update

**Model Contact**
- Campos com `?` (ponto de interrogação) são **opcionais** no banco
- `userId Int` → chave estrangeira que referencia o User
- `@relation(...)` → define o relacionamento com User
- `onDelete: Cascade` → se o User for deletado, seus contatos são deletados junto

**Model Phone**
- Separado em tabela própria pois um contato pode ter múltiplos telefones
- `onDelete: Cascade` → se o Contact for deletado, seus telefones são deletados junto

### Diagrama de relacionamentos

```
User (1) ────────< Contact (N) ────────< Phone (N)
  id                  id                    id
  name                name                  number
  email               email?                label?
  password            address?              contactId (FK)
  role                notes?
                      userId (FK)
```

### Migrations

Uma migration é um arquivo SQL gerado automaticamente pelo Prisma que descreve as alterações no banco. Ao rodar `prisma migrate dev`, o Prisma:
1. Compara o schema atual com o estado do banco
2. Gera o SQL necessário para sincronizá-los
3. Executa esse SQL no banco
4. Salva o arquivo de migration em `prisma/migrations/`

Isso garante que o histórico de mudanças no banco seja versionado junto com o código.

### Seed — Dados de Exemplo

O arquivo `prisma/seed.ts` é um script que popula o banco com dados iniciais de exemplo. É útil para desenvolvimento e testes, pois elimina a necessidade de criar dados manualmente a cada vez que o banco é resetado.

```bash
npx prisma db seed
```

O seed deste projeto cria:
- **3 usuários** — um ADMIN e dois USERs comuns (todos com senha `123456`)
- **6 contatos** distribuídos entre os usuários
- **8 telefones** vinculados aos contatos

**Como o seed funciona internamente:**
1. Apaga todos os dados existentes (na ordem correta para respeitar as chaves estrangeiras: phones → contacts → users)
2. Recria os usuários com senhas em hash bcrypt
3. Cria os contatos com seus telefones aninhados usando a sintaxe `create` do Prisma

O seed é idempotente — pode ser rodado várias vezes sem duplicar dados, pois limpa o banco antes de popular.

**Diferença entre migrate e seed:**

| Comando | O que faz |
|---------|-----------|
| `prisma migrate deploy` | Cria a **estrutura** do banco (tabelas, colunas, índices) |
| `prisma db seed` | Insere **dados** no banco (linhas nas tabelas) |

---

## 5. Módulo Prisma

### PrismaService

```typescript
// src/prisma/prisma.service.ts

import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }
}
```

**Por que estender o PrismaClient?**
Ao fazer `extends PrismaClient`, o `PrismaService` herda todos os métodos do Prisma (`this.prisma.user.findMany()`, `this.prisma.contact.create()`, etc.). Isso significa que em qualquer Service da aplicação, basta injetar o `PrismaService` e já ter acesso completo ao banco.

**OnModuleInit**
É uma interface do NestJS. O método `onModuleInit()` é chamado automaticamente quando o módulo é carregado. Usamos para abrir a conexão com o banco (`$connect()`) antes de qualquer requisição chegar.

**Driver Adapter (PrismaPg)**
O Prisma 7 introduziu o conceito de driver adapters — uma camada que desacopla o Prisma do driver de banco de dados específico. O `PrismaPg` é o adapter para PostgreSQL.

### PrismaModule

```typescript
// src/prisma/prisma.module.ts

import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

**@Global()**
Com esse decorator, o `PrismaModule` fica disponível em toda a aplicação. Sem isso, cada módulo que precisasse do banco teria que importar o `PrismaModule` explicitamente.

---

## 6. Módulo de Usuários

### DTO de Criação

```typescript
// src/users/dto/create-user.dto.ts

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsEnum(Role)
  @IsOptional()
  role?: Role;
}
```

Os decorators do `class-validator` definem as regras de validação:
- `@IsNotEmpty()` → não pode ser vazio
- `@IsEmail()` → deve ser um email válido
- `@MinLength(6)` → mínimo de 6 caracteres
- `@IsOptional()` → campo não obrigatório

Se alguma validação falhar, o NestJS retorna automaticamente um erro `400 Bad Request` com a mensagem descritiva.

### UsersService

```typescript
// src/users/users.service.ts (trechos principais)

async create(dto: CreateUserDto) {
  // 1. Verifica se email já existe
  const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
  if (exists) throw new ConflictException('Email já cadastrado');

  // 2. Gera o hash da senha (nunca salvar senha pura!)
  const hash = await bcrypt.hash(dto.password, 10);

  // 3. Cria o usuário no banco
  const user = await this.prisma.user.create({
    data: { ...dto, password: hash },
  });

  // 4. Remove a senha do objeto antes de retornar
  const { password, ...result } = user;
  return result;
}
```

**O que é o número 10 no bcrypt.hash?**
É o "salt rounds" — quantas vezes o algoritmo de hash é aplicado. Quanto maior, mais seguro e mais lento. 10 é o valor recomendado para a maioria das aplicações: seguro o suficiente sem impactar a performance.

**Por que desestruturar `{ password, ...result }`?**
Essa sintaxe JavaScript separa o campo `password` do restante do objeto. Retornamos apenas `result` (sem a senha), garantindo que a senha hashed nunca trafegue na resposta da API.

### Métodos do UsersService

| Método | O que faz |
|--------|-----------|
| `create(dto)` | Valida email único, hasha a senha, cria o usuário |
| `findAll()` | Lista todos os usuários (sem senhas) |
| `findOne(id)` | Busca um usuário por ID, lança 404 se não existir |
| `findByEmail(email)` | Busca por email (usado pelo AuthService no login) |
| `update(id, dto)` | Atualiza dados, re-hasha a senha se ela foi alterada |
| `remove(id)` | Deleta o usuário (e seus contatos, por Cascade) |

---

## 7. Módulo de Autenticação

### Como funciona o fluxo de autenticação JWT

```
1. Cliente envia email + senha para POST /auth/login
2. AuthService busca o usuário pelo email
3. AuthService compara a senha com o hash do banco (bcrypt.compare)
4. Se correto: gera um token JWT assinado com o JWT_SECRET
5. Token é retornado ao cliente
6. Nas próximas requisições, cliente envia o token no header:
   Authorization: Bearer <token>
7. O JwtAuthGuard intercepta, valida o token, extrai o payload
8. Os dados do usuário ficam disponíveis em req.user
```

### JWT Strategy

```typescript
// src/auth/jwt.strategy.ts

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: process.env.JWT_SECRET ?? 'fallback_secret',
    });
  }

  validate(payload: { sub: number; email: string; role: string }) {
    return { id: payload.sub, email: payload.email, role: payload.role };
  }
}
```

**Como a Strategy funciona?**
O Passport é uma biblioteca de autenticação. Ao herdar de `PassportStrategy(Strategy)`:
- `jwtFromRequest` → onde extrair o token (do header `Authorization: Bearer`)
- `secretOrKey` → a chave secreta para verificar a assinatura do token

O método `validate()` é chamado automaticamente após a validação bem-sucedida do token. O que ele retornar é o que fica disponível como `req.user` nas rotas protegidas.

### O Payload do Token JWT

```json
{
  "sub": 1,
  "email": "admin@email.com",
  "role": "ADMIN",
  "iat": 1777750707,
  "exp": 1777779507
}
```

- `sub` → subject (ID do usuário — convenção do JWT)
- `iat` → issued at (quando foi gerado)
- `exp` → expiration (quando expira — configurado para 8 horas)

### Guards

**JwtAuthGuard**
```typescript
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
```
Estende o guard padrão do Passport para JWT. Quando aplicado a uma rota com `@UseGuards(JwtAuthGuard)`, ele:
1. Extrai o token do header
2. Valida a assinatura
3. Chama o `validate()` da Strategy
4. Se inválido → retorna 401 Unauthorized automaticamente

**RolesGuard**
```typescript
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) return true;

    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.includes(user.role);
  }
}
```

O `Reflector` é uma ferramenta do NestJS para ler metadados. Ele lê os roles definidos pelo decorator `@Roles()` na rota e compara com o role do usuário autenticado. Se o usuário não tiver o role necessário → retorna 403 Forbidden.

### Decorators Customizados

**@Roles(...)**
```typescript
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
```
`SetMetadata` anexa metadados à rota. O `RolesGuard` lê esses metadados para saber quais roles têm acesso. Uso:
```typescript
@Roles(Role.ADMIN)
@Get()
findAll() { ... }
```

**@CurrentUser()**
```typescript
export const CurrentUser = createParamDecorator(
  (_data, ctx: ExecutionContext) => {
    return ctx.switchToHttp().getRequest().user;
  },
);
```
Permite extrair o usuário autenticado diretamente como parâmetro do método:
```typescript
@Get()
findAll(@CurrentUser() user: { id: number; role: Role }) {
  return this.service.findAll(user.id, user.role);
}
```
Sem esse decorator, seria necessário injetar o objeto `Request` inteiro e acessar `req.user` manualmente — menos elegante.

---

## 8. Módulo de Contatos

### DTO de Criação com Validação Aninhada

```typescript
export class PhoneDto {
  @IsString()
  @IsNotEmpty()
  number: string;

  @IsString()
  @IsOptional()
  label?: string;
}

export class CreateContactDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsArray()
  @ValidateNested({ each: true })  // valida cada item do array
  @Type(() => PhoneDto)            // necessário para class-transformer instanciar PhoneDto
  @IsOptional()
  phones?: PhoneDto[];
}
```

`@ValidateNested({ each: true })` garante que cada objeto dentro do array `phones` seja validado pelas regras do `PhoneDto`. O `@Type(() => PhoneDto)` é necessário para o `class-transformer` saber em qual classe instanciar os objetos do array.

### ContactsService — Lógica de Autorização

```typescript
async findAll(userId: number, role: Role) {
  const where = role === Role.ADMIN ? {} : { userId };
  return this.prisma.contact.findMany({ where, include: this.includePhones });
}
```

Aqui está a regra de negócio central de autorização:
- Se o usuário é **ADMIN** → `where = {}` → sem filtro → retorna todos os contatos
- Se é **USER** → `where = { userId }` → filtra apenas os contatos desse usuário

```typescript
async findOne(id: number, userId: number, role: Role) {
  const contact = await this.prisma.contact.findUnique({ where: { id } });

  if (!contact) throw new NotFoundException(`Contato #${id} não encontrado`);
  
  if (role !== Role.ADMIN && contact.userId !== userId) {
    throw new ForbiddenException('Acesso negado');
  }

  return contact;
}
```

Um usuário comum tentando acessar o contato de outro usuário recebe 403 Forbidden.

### Atualização de Telefones

```typescript
phones: dto.phones
  ? { deleteMany: {}, create: dto.phones }
  : undefined,
```

Ao atualizar um contato com novos telefones, a estratégia usada é:
1. `deleteMany: {}` → deleta todos os telefones existentes do contato
2. `create: dto.phones` → cria os novos telefones

Essa é uma abordagem simples e eficiente para atualizar coleções aninhadas no Prisma.

### ContactsController — Guards no Nível do Controller

```typescript
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('contacts')
export class ContactsController { ... }
```

Ao colocar `@UseGuards` no nível da classe (e não em cada método), todos os endpoints do controller herdam os guards automaticamente. Isso significa que todas as rotas de `/contacts` exigem autenticação JWT.

---

## 9. Validação de Dados

### ValidationPipe Global

```typescript
// src/main.ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
```

Configurado em `main.ts`, o `ValidationPipe` intercepta todas as requisições antes de chegarem ao controller:
1. Transforma o body JSON em instâncias das classes DTO
2. Executa as validações dos decorators
3. Se houver erro → retorna 400 automaticamente com mensagem descritiva
4. `whitelist: true` → remove automaticamente qualquer campo que não esteja declarado no DTO (proteção contra injeção de campos extras)

### Exemplo de Resposta de Validação

Ao enviar um email inválido:
```json
{
  "message": [
    "email must be an email"
  ],
  "error": "Bad Request",
  "statusCode": 400
}
```

---

## 10. Segurança

### Proteção de Senhas (bcrypt)

```
Senha original: "123456"
Hash gerado:    "$2b$10$X9mE8K3v5N2q1P6hR4wT7O..."
```

O bcrypt é um algoritmo de hash projetado especificamente para senhas. Suas características de segurança:
- **Unidirecional**: impossível reverter o hash para a senha original
- **Salt automático**: adiciona dados aleatórios antes de hashear, prevenindo ataques de rainbow table
- **Lento por design**: dificulta ataques de força bruta

Para verificar uma senha, usamos `bcrypt.compare(senhaDigitada, hashNoBanco)` — o bcrypt extrai o salt do hash armazenado e aplica o mesmo processo.

### Proteção de Rotas (JWT)

Cada token JWT é assinado com o `JWT_SECRET` definido no `.env`. Sem conhecer o secret, é impossível gerar um token válido ou falsificar um existente. O token expira em 8 horas, limitando o tempo de exposição caso seja comprometido.

### Variáveis de Ambiente (.env)

```
DATABASE_URL="postgresql://postgres:senha@localhost:5433/agenda_contatos"
JWT_SECRET="sua_chave_secreta"
```

Dados sensíveis ficam no `.env` e nunca são commitados no repositório (o `.gitignore` já os exclui). Em produção, essas variáveis são configuradas diretamente no ambiente do servidor.

### Whitelist no ValidationPipe

Com `whitelist: true`, campos não declarados no DTO são removidos automaticamente. Isso impede que um cliente mal-intencionado injete campos extras (como tentar forçar `role: "ADMIN"` numa rota que não deveria aceitar esse campo).

---

## 11. Fluxo Completo de uma Requisição

### Exemplo: Criar um contato

```
POST /contacts
Authorization: Bearer eyJhbGci...
Content-Type: application/json

{
  "name": "João Silva",
  "email": "joao@email.com",
  "phones": [{ "number": "11999999999", "label": "celular" }]
}
```

**Passo a passo interno:**

```
1. Requisição chega ao NestJS

2. JwtAuthGuard intercepta:
   → Extrai o token do header Authorization
   → Valida a assinatura com JWT_SECRET
   → Decodifica o payload: { sub: 1, email: "admin@email.com", role: "ADMIN" }
   → Chama validate() da JwtStrategy
   → Salva { id: 1, email: "admin@email.com", role: "ADMIN" } em req.user
   → Deixa a requisição passar

3. RolesGuard intercepta:
   → Verifica se há @Roles() definido na rota
   → Não há → deixa passar

4. ValidationPipe intercepta:
   → Transforma o body em instância de CreateContactDto
   → Valida todos os campos
   → "name" está presente ✓
   → "email" é um email válido ✓
   → "phones" é um array com objetos válidos ✓
   → Deixa a requisição passar

5. ContactsController.create() é chamado:
   → Recebe createContactDto (body validado)
   → Recebe user via @CurrentUser() → { id: 1, role: "ADMIN" }
   → Chama contactsService.create(dto, userId=1)

6. ContactsService.create() executa:
   → Verifica se tem email ou telefone (tem ambos) ✓
   → Chama prisma.contact.create({
        data: {
          name: "João Silva",
          email: "joao@email.com",
          userId: 1,
          phones: { create: [{ number: "11999999999", label: "celular" }] }
        },
        include: { phones: true }
      })

7. Prisma executa o SQL no PostgreSQL:
   → INSERT INTO "Contact" (name, email, userId, ...) VALUES (...)
   → INSERT INTO "Phone" (number, label, contactId) VALUES (...)

8. PostgreSQL retorna os dados inseridos

9. ContactsService retorna o contato com telefones para o Controller

10. Controller retorna a resposta HTTP 201 Created com o JSON do contato
```

---

## 12. Decisões Técnicas

### Por que usar Prisma em vez de TypeORM?

O TypeORM é outra opção popular de ORM para NestJS. O Prisma foi escolhido porque:
- O schema é mais legível e declarativo
- O cliente gerado tem tipagem TypeScript mais precisa
- As migrations são mais confiáveis e versionadas
- A documentação é excelente

### Por que JWT e não Sessions?

Sessions armazenam estado no servidor (geralmente em banco ou Redis). JWT é stateless — o token carrega as informações do usuário e é validado sem consultar o banco. Isso facilita escalabilidade horizontal (múltiplos servidores).

### Por que separar Phone em tabela própria?

Se armazenássemos telefones como um array no campo do contato (usando JSON), perderíamos:
- Capacidade de filtrar contatos por número de telefone
- Integridade referencial do banco
- Escalabilidade da estrutura

Tabelas separadas seguem a **Primeira Forma Normal (1FN)** do banco relacional: cada campo deve ter um único valor atômico.

### Por que Docker para o banco e não instalação direta?

Durante o desenvolvimento deste projeto, ficou evidente o custo de instalar e configurar o PostgreSQL diretamente no Windows: definição de senha, edição do `pg_hba.conf`, reinicialização de serviços, conflito de portas entre versões. O Docker elimina todos esses passos e garante que qualquer pessoa que clonar o repositório consiga subir o banco identicamente com um único comando. É a escolha padrão em times de desenvolvimento profissionais.

### Por que @Global() no PrismaModule?

O Prisma é necessário em todos os módulos (Users, Contacts, etc.). Sem `@Global()`, cada módulo teria que importar explicitamente o `PrismaModule`. Com `@Global()`, basta importar uma vez no `AppModule` e fica disponível em toda a aplicação — sem repetição.
