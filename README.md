# App de Árvore Genealógica

Este projeto é um sistema para cadastro de árvores genealógicas com:

- Backend em TypeScript com Express.js
- Frontend em TypeScript com Angular
- Banco de dados PostgreSQL

A ideia é permitir cadastrar pessoas e relações familiares (cônjuge, irmãos, pais e filhos), navegando e expandindo a árvore por botões na interface.

## Convenção de nomenclatura

Para este projeto, vamos usar nomes sem `_`, com separação por letra maiúscula:

- Banco, usuário e tabelas: PascalCase (ex.: `ArvoreGenealogica`, `People`, `Relationships`)
- Colunas e propriedades: camelCase (ex.: `firstName`, `birthDate`)
- Arquivos TypeScript: camelCase (ex.: `personController.ts`, `relationshipService.ts`)

## 1) Pré-requisitos

Instale os itens abaixo antes de começar:

1. Git
2. Node.js LTS (recomendado: 20.x)
3. npm (vem com Node.js)
4. Angular CLI
5. PostgreSQL (recomendado: 16)
6. (Opcional) pgAdmin para gerenciar o banco visualmente

### Comandos para validar instalação

```bash
git --version
node --version
npm --version
ng version
psql --version
```

Se o Angular CLI não estiver instalado:

```bash
npm install -g @angular/cli
```

## 2) Estrutura inicial do projeto

Na pasta raiz do workspace, vamos criar duas aplicações:

- backend
- frontend

Estrutura esperada:

```text
trabalho-projeto-software-2/
  README.md
  backend/
  frontend/
```

## 3) Configuração do PostgreSQL

### 3.1 Criar banco e usuário

Abra o terminal do PostgreSQL (psql) e execute:

```sql
CREATE USER "ArvoreUser" WITH PASSWORD 'arvoreSenhaForte';
CREATE DATABASE "ArvoreGenealogica" OWNER "ArvoreUser";
\c "ArvoreGenealogica";
```

### 3.2 Criar tabelas iniciais

Execute este script SQL no banco `ArvoreGenealogica`:

```sql
```

Ou, se preferir usar a estrutura versionada do projeto, aplique o schema oficial que fica em `backend/sql/schema.sql`.

Passos:

```bash
cd backend
npm install
npm run db:apply
npm run db:seed
```

Esse comando usa o script `backend/scripts/apply-schema.js` e recria automaticamente:

- `usuarios`
- `cidades`
- `livros`
- `pessoas`
- `Relationships`

Incluindo:

- chaves primarias
- chaves estrangeiras
- restricoes `UNIQUE`
- restricao de tipos de relacao em `Relationships`

Para popular o banco com um cenario realista de teste, use tambem:

```bash
cd backend
npm run db:seed
```

Esse seed fica em `backend/sql/sample-data.sql` e recria dados consistentes para:

- login com usuarios de teste
- cidades e livros
- pessoas em varias geracoes
- relacoes de conjuge, pais, filhos e irmaos
- nomes com pequenas variacoes ortograficas para testar busca fuzzy

## 4) Criando o Backend (Express + TypeScript)

Na raiz do projeto:

```bash
mkdir backend
cd backend
npm init -y
```

### 4.1 Instalar dependências

Dependências de runtime:

```bash
npm install express cors helmet dotenv pg uuid zod
```

Dependências de desenvolvimento:

```bash
npm install -D typescript ts-node-dev @types/node @types/express @types/cors @types/uuid
```

### 4.2 Inicializar TypeScript

```bash
npx tsc --init
```

Edite o `tsconfig.json` com uma base mínima:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

### 4.3 Criar estrutura de pastas

```bash
mkdir src
mkdir src/config src/routes src/controllers src/services src/repositories src/types
```

Sugestão de nomes de arquivos no backend:

- `src/server.ts`
- `src/routes/personRoutes.ts`
- `src/routes/relationshipRoutes.ts`
- `src/controllers/personController.ts`
- `src/controllers/relationshipController.ts`
- `src/services/personService.ts`
- `src/services/relationshipService.ts`

### 4.4 Criar scripts no package.json

No `package.json` do backend, ajuste os scripts para:

```json
{
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "db:apply": "node scripts/apply-schema.js"
  }
}
```

### 4.5 Variáveis de ambiente

Crie um arquivo `.env` em `backend/`:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ArvoreGenealogica
DB_USER=ArvoreUser
DB_PASSWORD=arvoreSenhaForte
```

### 4.6 Rodar backend

```bash
npm run dev
```

Servidor esperado em:

- http://localhost:3000

## 5) Criando o Frontend (Angular + TypeScript)

Volte para a raiz do projeto e execute:

```bash
cd ..
ng new frontend --routing --style=scss
cd frontend
```

Quando o Angular CLI perguntar:

- Would you like to add Angular routing? -> Yes
- Which stylesheet format would you like to use? -> SCSS

### 5.1 Instalar dependências úteis

```bash
npm install axios
```

Você também pode usar o `HttpClient` nativo do Angular sem axios (recomendado para projetos Angular).

### 5.2 Gerar módulos/componentes iniciais

```bash
ng generate module core
ng generate module shared
ng generate module features/familyTree --routing
ng generate component features/familyTree/pages/personForm
ng generate component features/familyTree/pages/personDetails
ng generate component features/familyTree/components/relationsList
ng generate service core/services/person
ng generate service core/services/relationship
```

Observação: o Angular CLI pode normalizar automaticamente nomes de arquivos para `kebab-case` em alguns artefatos gerados. O importante aqui é evitar `_` e manter consistência no padrão adotado.

### 5.3 Rodar frontend

```bash
ng serve -o
```

App esperado em:

- http://localhost:4200

## 6) Integração Frontend x Backend

No Angular, configure uma variável de ambiente para a API.

Arquivo `frontend/src/environments/environment.ts`:

```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api'
};
```

No backend, prefira versionar rotas assim:

- `/api/people`
- `/api/relationships`

## 7) Rotas mínimas sugeridas no backend

### Pessoas

- `POST /api/people` -> criar pessoa
- `GET /api/people/:id` -> buscar pessoa por id
- `PUT /api/people/:id` -> atualizar pessoa
- `DELETE /api/people/:id` -> remover pessoa
- `POST /api/people/bulkImport` -> importar pessoas e relações em massa via JSON

Exemplo de importação em massa:

```json
{
  "people": [
    {
      "importId": "old-1",
      "nome": "Giuseppe",
      "sobrenome": "Rossi",
      "sexo": "M",
      "data_nascimento": "1880-04-12",
      "data_obito": null,
      "observacoes": "Cidade de nascimento: Treviso"
    },
    {
      "importId": "old-2",
      "nome": "Maria",
      "sobrenome": "Bianchi",
      "sexo": "F",
      "data_nascimento": "1883-09-02"
    }
  ],
  "relationships": [
    {
      "personImportId": "old-1",
      "relatedPersonImportId": "old-2",
      "relationType": "SPOUSE"
    }
  ]
}
```

A resposta retorna um `idMap`, relacionando cada `importId` antigo ao novo `id` criado no banco.

### Relações

- `POST /api/relationships` -> criar relação
- `DELETE /api/relationships/:id` -> remover relação
- `GET /api/people/:id/relations` -> listar relações da pessoa

## 8) Regras de negócio iniciais recomendadas

1. Relação de cônjuge deve ser bidirecional.
2. Relação pai/filho deve manter consistência nos dois sentidos.
3. Evitar duplicidade de relações.
4. Não permitir relação de uma pessoa com ela mesma.

## 9) Comandos principais (resumo rápido)

### Backend

```bash
cd backend
npm install
npm run db:apply
npm run dev
```

### Frontend

```bash
cd frontend
npm install
ng serve -o
```

### Banco (psql)

```sql
\c "ArvoreGenealogica";
SELECT * FROM pessoas;
SELECT * FROM "Relationships";
```

## 10) Replicar estrutura do banco em outro ambiente

Se alguem precisar recriar a estrutura do banco do projeto em outra maquina ou outro PostgreSQL, use os arquivos abaixo:

- `backend/sql/schema.sql`
- `backend/scripts/apply-schema.js`

Fluxo recomendado:

```bash
cd backend
npm install
npm run db:apply
```

Esse processo depende das variaveis do arquivo `.env` do backend:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ArvoreGenealogica
DB_USER=ArvoreUser
DB_PASSWORD=arvoreSenhaForte
```

Se quiser somente consultar ou aplicar manualmente, tambem pode abrir o arquivo `backend/sql/schema.sql` e executar o conteudo no PostgreSQL de destino.

---
