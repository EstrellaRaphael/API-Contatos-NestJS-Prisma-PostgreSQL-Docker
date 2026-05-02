# Tutorial de Testes — API de Agenda de Contatos

Este tutorial guia você desde a configuração do ambiente até a execução e teste de todas as rotas da API, usando o Postman.

## Sumário

1. [Pré-requisitos](#1-pré-requisitos)
2. [Configurando o ambiente](#2-configurando-o-ambiente)
3. [Iniciando a API](#3-iniciando-a-api)
4. [Configurando o Postman](#4-configurando-o-postman)
5. [Testando Usuários](#5-testando-usuários)
6. [Testando Autenticação](#6-testando-autenticação)
7. [Testando Contatos](#7-testando-contatos)
8. [Testando Regras de Segurança](#8-testando-regras-de-segurança)
9. [Referência rápida de erros](#9-referência-rápida-de-erros)

---

## 1. Pré-requisitos

Antes de começar, certifique-se de ter:

- **Node.js 18+** instalado → verifique com `node --version`
- **Docker Desktop** instalado e rodando → [download aqui](https://www.docker.com/products/docker-desktop/)
- **Postman** instalado → [download aqui](https://www.postman.com/downloads/)
- O projeto clonado/baixado na sua máquina

> O banco de dados PostgreSQL roda dentro do Docker — não é necessário instalar o PostgreSQL separadamente.

---

## 2. Configurando o ambiente

### 2.1 Instalar dependências

Abra o terminal na pasta do projeto e execute:

```bash
npm install
```

### 2.2 Subir o banco de dados com Docker

Com o Docker Desktop aberto, rode na pasta do projeto:

```bash
docker compose up -d
```

Isso baixa a imagem do PostgreSQL (apenas na primeira vez) e sobe o banco automaticamente configurado. Aguarde aparecer `Container agenda_contatos_db Started`.

Para verificar se o banco está rodando:
```bash
docker ps
```

Você verá o container `agenda_contatos_db` com status `Up`.

### 2.3 Configurar o arquivo .env

O arquivo `.env` já está configurado para o Docker:

```env
DATABASE_URL="postgresql://postgres:postgres123@localhost:5434/agenda_contatos?schema=public"
JWT_SECRET="sua_chave_secreta_troque_em_producao"
```

Não é necessário alterar nada.

### 2.4 Criar as tabelas e popular o banco

```bash
# Cria todas as tabelas
npx prisma migrate deploy

# Gera o client TypeScript
npx prisma generate

# Popula o banco com dados de exemplo
npx prisma db seed
```

O comando `migrate deploy` lê os arquivos de migration que já estão no repositório (pasta `prisma/migrations/`) e cria todas as tabelas automaticamente.

O comando `db seed` popula o banco com os seguintes dados de exemplo — todos com senha `123456`:

| Usuário | Role | Contatos |
|---------|------|----------|
| admin@email.com | ADMIN | 3 contatos |
| maria@email.com | USER | 2 contatos |
| joao@email.com | USER | 1 contato |

> Você pode usar esses usuários diretamente nos testes de login abaixo, sem precisar criar nada manualmente.

---

## 3. Iniciando a API

```bash
npm run start:dev
```

Aguarde aparecer a mensagem:
```
[NestApplication] Nest application successfully started
```

A API estará rodando em `http://localhost:3000`.

> Deixe o terminal aberto. A API precisa estar rodando para os testes funcionarem.

---

## 4. Configurando o Postman

### 4.1 Criar uma Collection

1. Abra o Postman
2. Clique em **Collections** no painel esquerdo
3. Clique em **+** para criar uma nova collection
4. Nomeie como `API Agenda de Contatos`

### 4.2 Criar uma variável de ambiente para o token

Isso vai facilitar o uso do token JWT em todas as requisições:

1. Clique em **Environments** no painel esquerdo
2. Clique em **+** para criar um novo ambiente
3. Nomeie como `Local`
4. Adicione uma variável:
   - **Variable**: `token`
   - **Initial value**: (deixe vazio por enquanto)
5. Clique em **Save**
6. Selecione o ambiente `Local` no canto superior direito do Postman

Depois do login, você vai colar o token nessa variável e todas as requisições vão usá-lo automaticamente.

---

## 5. Testando Usuários

### 5.1 Criar um usuário Administrador

**Nova requisição:**
- Método: `POST`
- URL: `http://localhost:3000/users`
- Aba **Body** → **raw** → **JSON**

```json
{
  "name": "Administrador",
  "email": "admin@email.com",
  "password": "123456",
  "role": "ADMIN"
}
```

**Clique em Send.**

**Resposta esperada (201 Created):**
```json
{
  "id": 1,
  "name": "Administrador",
  "email": "admin@email.com",
  "role": "ADMIN",
  "createdAt": "2026-05-02T19:38:00.143Z",
  "updatedAt": "2026-05-02T19:38:00.143Z"
}
```

> Note que a senha **não aparece** na resposta — isso é intencional e é uma medida de segurança.

---

### 5.2 Criar um usuário comum

```json
{
  "name": "Maria Souza",
  "email": "maria@email.com",
  "password": "123456"
}
```

**Resposta esperada (201 Created):**
```json
{
  "id": 2,
  "name": "Maria Souza",
  "email": "maria@email.com",
  "role": "USER",
  "createdAt": "...",
  "updatedAt": "..."
}
```

> O campo `role` não foi enviado, então o valor padrão `USER` foi atribuído automaticamente.

---

### 5.3 Listar todos os usuários

- Método: `GET`
- URL: `http://localhost:3000/users`

**Resposta esperada (200 OK):**
```json
[
  {
    "id": 1,
    "name": "Administrador",
    "email": "admin@email.com",
    "role": "ADMIN",
    "createdAt": "..."
  },
  {
    "id": 2,
    "name": "Maria Souza",
    "email": "maria@email.com",
    "role": "USER",
    "createdAt": "..."
  }
]
```

---

### 5.4 Buscar usuário por ID

- Método: `GET`
- URL: `http://localhost:3000/users/1`

**Resposta esperada (200 OK):**
```json
{
  "id": 1,
  "name": "Administrador",
  "email": "admin@email.com",
  "role": "ADMIN",
  "createdAt": "...",
  "updatedAt": "..."
}
```

---

### 5.5 Atualizar usuário

- Método: `PATCH`
- URL: `http://localhost:3000/users/2`
- Body:

```json
{
  "name": "Maria Oliveira"
}
```

**Resposta esperada (200 OK):**
```json
{
  "id": 2,
  "name": "Maria Oliveira",
  "email": "maria@email.com",
  "role": "USER",
  "createdAt": "...",
  "updatedAt": "..."
}
```

---

### 5.6 Teste de validação — email inválido

Tente criar um usuário com email inválido:

```json
{
  "name": "Teste",
  "email": "nao-e-um-email",
  "password": "123456"
}
```

**Resposta esperada (400 Bad Request):**
```json
{
  "message": ["email must be an email"],
  "error": "Bad Request",
  "statusCode": 400
}
```

---

### 5.7 Teste de validação — email duplicado

Tente criar outro usuário com o mesmo email do admin:

```json
{
  "name": "Outro Admin",
  "email": "admin@email.com",
  "password": "123456"
}
```

**Resposta esperada (409 Conflict):**
```json
{
  "message": "Email já cadastrado",
  "error": "Conflict",
  "statusCode": 409
}
```

---

## 6. Testando Autenticação

### 6.1 Login com o Admin

- Método: `POST`
- URL: `http://localhost:3000/auth/login`
- Body:

```json
{
  "email": "admin@email.com",
  "password": "123456"
}
```

**Resposta esperada (200 OK):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 6.2 Salvar o token no Postman

1. Copie o valor do `access_token` (sem as aspas)
2. Clique em **Environments** → selecione `Local`
3. Cole o token no campo **Current value** da variável `token`
4. Clique em **Save**

Agora você pode usar `{{token}}` em qualquer requisição.

---

### 6.3 Login com senha errada

```json
{
  "email": "admin@email.com",
  "password": "senhaerrada"
}
```

**Resposta esperada (401 Unauthorized):**
```json
{
  "message": "Credenciais inválidas",
  "error": "Unauthorized",
  "statusCode": 401
}
```

---

## 7. Testando Contatos

Para todas as requisições de contatos, adicione o token no header:

**Aba Authorization:**
- Type: `Bearer Token`
- Token: `{{token}}`

---

### 7.1 Criar contato com email e telefone

- Método: `POST`
- URL: `http://localhost:3000/contacts`
- Authorization: Bearer Token → `{{token}}`
- Body:

```json
{
  "name": "João Silva",
  "email": "joao@email.com",
  "address": "Rua das Flores, 123 - São Paulo",
  "notes": "Cliente VIP",
  "phones": [
    { "number": "11999999999", "label": "celular" },
    { "number": "1133334444", "label": "trabalho" }
  ]
}
```

**Resposta esperada (201 Created):**
```json
{
  "id": 1,
  "name": "João Silva",
  "email": "joao@email.com",
  "address": "Rua das Flores, 123 - São Paulo",
  "notes": "Cliente VIP",
  "userId": 1,
  "createdAt": "...",
  "updatedAt": "...",
  "phones": [
    { "id": 1, "number": "11999999999", "label": "celular", "contactId": 1 },
    { "id": 2, "number": "1133334444", "label": "trabalho", "contactId": 1 }
  ]
}
```

---

### 7.2 Criar contato só com telefone (sem email)

```json
{
  "name": "Carlos Pereira",
  "phones": [
    { "number": "21988887777", "label": "celular" }
  ]
}
```

**Resposta esperada (201 Created)** — funciona pois tem ao menos um telefone.

---

### 7.3 Criar contato só com email (sem telefone)

```json
{
  "name": "Ana Lima",
  "email": "ana@email.com"
}
```

**Resposta esperada (201 Created)** — funciona pois tem email.

---

### 7.4 Listar todos os contatos

- Método: `GET`
- URL: `http://localhost:3000/contacts`
- Authorization: Bearer Token → `{{token}}`

**Resposta esperada (200 OK):** lista com todos os contatos do usuário autenticado.

> Se estiver logado como ADMIN, retorna os contatos de **todos** os usuários.
> Se estiver logado como USER, retorna apenas os **próprios contatos**.

---

### 7.5 Buscar contato por ID

- Método: `GET`
- URL: `http://localhost:3000/contacts/1`
- Authorization: Bearer Token → `{{token}}`

**Resposta esperada (200 OK):** dados do contato com seus telefones.

---

### 7.6 Atualizar contato

- Método: `PATCH`
- URL: `http://localhost:3000/contacts/1`
- Authorization: Bearer Token → `{{token}}`
- Body:

```json
{
  "name": "João Silva Atualizado",
  "phones": [
    { "number": "11977776666", "label": "celular novo" }
  ]
}
```

**Resposta esperada (200 OK):** contato atualizado. Os telefones anteriores são substituídos pelos novos.

---

### 7.7 Deletar contato

- Método: `DELETE`
- URL: `http://localhost:3000/contacts/3`
- Authorization: Bearer Token → `{{token}}`

**Resposta esperada (200 OK):**
```json
{
  "message": "Contato removido com sucesso"
}
```

---

## 8. Testando Regras de Segurança

### 8.1 Acessar contatos sem token

- Método: `GET`
- URL: `http://localhost:3000/contacts`
- **Sem nenhum token**

**Resposta esperada (401 Unauthorized):**
```json
{
  "message": "Unauthorized",
  "statusCode": 401
}
```

---

### 8.2 Criar contato sem nenhuma forma de contato

- Método: `POST`
- URL: `http://localhost:3000/contacts`
- Authorization: Bearer Token → `{{token}}`
- Body:

```json
{
  "name": "Só o Nome"
}
```

**Resposta esperada (400 Bad Request):**
```json
{
  "message": "Informe ao menos um email ou telefone",
  "error": "Bad Request",
  "statusCode": 400
}
```

---

### 8.3 Usuário comum tentando ver contato de outro usuário

1. Faça login com Maria (usuário comum):

```json
{
  "email": "maria@email.com",
  "password": "123456"
}
```

2. Salve o token de Maria no Postman.

3. Tente buscar o contato criado pelo Admin (id: 1):

- Método: `GET`
- URL: `http://localhost:3000/contacts/1`
- Authorization: Bearer Token → token da Maria

**Resposta esperada (403 Forbidden):**
```json
{
  "message": "Acesso negado",
  "error": "Forbidden",
  "statusCode": 403
}
```

---

### 8.4 Buscar contato inexistente

- Método: `GET`
- URL: `http://localhost:3000/contacts/999`
- Authorization: Bearer Token → `{{token}}`

**Resposta esperada (404 Not Found):**
```json
{
  "message": "Contato #999 não encontrado",
  "error": "Not Found",
  "statusCode": 404
}
```

---

### 8.5 Token inválido ou expirado

Use um token inválido qualquer:

- Authorization: Bearer Token → `tokeninvalido123`

**Resposta esperada (401 Unauthorized):**
```json
{
  "message": "Unauthorized",
  "statusCode": 401
}
```

---

## 9. Referência rápida de erros

| Código | Significado | Causa comum |
|--------|-------------|-------------|
| 200 | OK | Requisição bem-sucedida (GET, PATCH, DELETE) |
| 201 | Created | Recurso criado com sucesso (POST) |
| 400 | Bad Request | Dados inválidos ou faltando campos obrigatórios |
| 401 | Unauthorized | Token ausente, inválido ou expirado |
| 403 | Forbidden | Autenticado, mas sem permissão para o recurso |
| 404 | Not Found | Recurso não encontrado |
| 409 | Conflict | Email já cadastrado |

---

## Fluxo recomendado para testar tudo do zero

```
1.  POST /users          → Criar admin (role: ADMIN)
2.  POST /users          → Criar usuário comum (sem role)
3.  POST /auth/login     → Login com admin → salvar token
4.  POST /contacts       → Criar contato como admin
5.  POST /contacts       → Criar outro contato como admin
6.  GET  /contacts       → Listar contatos do admin
7.  GET  /contacts/1     → Buscar contato específico
8.  PATCH /contacts/1    → Atualizar contato
9.  POST /auth/login     → Login com usuário comum → salvar token
10. GET  /contacts       → Listar contatos (deve retornar vazio pois o comum não criou nenhum)
11. POST /contacts       → Criar contato como usuário comum
12. GET  /contacts/1     → Tentar ver contato do admin (deve retornar 403)
13. GET  /contacts       → Sem token (deve retornar 401)
14. DELETE /contacts/2   → Deletar contato como admin
```
