# Guidelines do Projeto

Este documento resume a estrutura atual do monorepo e define combinados para evoluir o software com consistencia.

## Visao Geral

O projeto e uma aplicacao de arvore genealogica com dois projetos principais:

- `backend`: API em TypeScript, Express e PostgreSQL.
- `frontend`: aplicacao Angular em TypeScript e SCSS.

O dominio atual cobre cadastro e consulta de pessoas, usuarios, cidades, livros de origem e relacionamentos familiares. A visualizacao da arvore usa dados de `pessoas` e `Relationships`.

## Estrutura do Monorepo

```text
.
+-- README.md
+-- backend/
|   +-- package.json
|   +-- scripts/
|   +-- sql/
|   +-- src/
|       +-- config/
|       +-- controllers/
|       +-- routes/
|       +-- types/
+-- frontend/
    +-- angular.json
    +-- package.json
    +-- src/
        +-- app/
        |   +-- core/
        |   +-- features/
        |   +-- shared/
        +-- main.ts
        +-- styles.scss
```

## Stack e Comandos

Backend:

```bash
cd backend
npm install
npm run db:apply
npm run dev
npm run build
```

Frontend:

```bash
cd frontend
npm install
npm start
npm run build
npm test
```

Servicos esperados em desenvolvimento:

- API: `http://localhost:3000`
- Frontend: `http://localhost:4200`
- Base da API no frontend: `http://localhost:3000/api`

## Banco de Dados

O schema versionado fica em `backend/sql/schema.sql`, aplicado por `backend/scripts/apply-schema.js`.

Tabelas atuais:

- `usuarios`
- `cidades`
- `livros`
- `pessoas`
- `Relationships`

Regras importantes:

- `pessoas.id` e um inteiro identity.
- `Relationships.id` e UUID.
- `Relationships.relationType` aceita `SPOUSE`, `PARENT`, `CHILD` e `SIBLING`.
- Relacionamentos nao devem duplicar a mesma combinacao de pessoa, pessoa relacionada e tipo.
- Relacionamentos familiares sao gravados tambem no sentido inverso quando aplicavel:
  - `PARENT` vira `CHILD`.
  - `CHILD` vira `PARENT`.
  - `SPOUSE` e `SIBLING` mantem o mesmo tipo.

Ao alterar estrutura de banco:

- Atualize `backend/sql/schema.sql`.
- Crie script em `backend/sql/migrations/` quando a mudanca precisar migrar bancos existentes.
- Ajuste scripts em `backend/scripts/` quando a migracao precisar de automacao.
- Atualize tipos/interfaces usados no backend e no frontend.

## Backend

### Organizacao

- `src/server.ts`: configura Express, middlewares, rotas e inicializacao do banco.
- `src/config/env.ts`: centraliza variaveis de ambiente.
- `src/config/database.ts`: configura `pg.Pool` e inicializacao minima.
- `src/routes/*Routes.ts`: registra rotas por recurso.
- `src/controllers/*Controller.ts`: valida entrada, executa queries e monta respostas.
- `src/types/models.ts`: tipos compartilhados do backend.

### Convencoes

- Use TypeScript estrito.
- Valide payloads e query params com `zod`.
- Use queries parametrizadas com `$1`, `$2`, etc.
- Retorne status HTTP explicitos: `201` para criacao, `200` para sucesso, `204` para delete sem corpo, `400` para entrada invalida, `404` para recurso inexistente.
- Em operacoes com mais de uma escrita relacionada, use transacao (`BEGIN`, `COMMIT`, `ROLLBACK`) com `pool.connect()`.
- Nao relacione uma pessoa com ela mesma.
- Preserve a regra de relacao inversa no backend, para o frontend nao precisar duplicar essa responsabilidade.

### Rotas Atuais

As rotas hoje usam verbos de acao no caminho:

- `GET /api/people/getAllPeople`
- `GET /api/people/searchPeople`
- `POST /api/people/createPerson`
- `POST /api/people/bulkImport`
- `GET /api/people/getPersonById/:id`
- `PUT /api/people/updatePerson/:id`
- `DELETE /api/people/deletePerson/:id`
- `GET /api/people/getPersonRelations/:id`
- `GET /api/relationships/getAllRelationships`
- `POST /api/relationships/createRelationship`
- `DELETE /api/relationships/deleteRelationship/:id`

Para novas rotas, escolha uma direcao antes de expandir a API: manter o padrao atual por consistencia imediata ou migrar gradualmente para REST (`GET /api/people`, `POST /api/people`, etc.). Evite misturar os dois estilos no mesmo recurso sem uma decisao explicita.

## Frontend

### Organizacao

- `src/app/app.routes.ts`: rotas da aplicacao.
- `src/app/core/constants/api.ts`: URL base da API.
- `src/app/core/services/`: servicos HTTP e interfaces de contrato.
- `src/app/features/`: telas e fluxos de produto.
- `src/app/shared/`: componentes, pipes ou utilitarios compartilhados.
- `src/styles.scss`: estilos globais e tokens visuais.

Rotas atuais da aplicacao:

- `/menu`
- `/login`
- `/cadastro-pessoas`
- `/consulta-pessoas`
- `/visualizer-tree`
- `/relatorio-familias`

### Convencoes Angular

- Prefira componentes standalone para novas telas, seguindo o padrao atual.
- Use `inject()` para injecao de dependencias quando estiver coerente com o arquivo existente.
- Use `signal` e `computed` para estado local de componentes.
- Centralize chamadas HTTP em servicos de `core/services`; componentes nao devem hardcodar URLs da API.
- Tipos de payload e resposta devem ficar proximos ao servico que consome o endpoint.
- Formularios devem usar Reactive Forms quando houver validacao ou fluxo de submissao relevante.
- Mantenha templates e estilos no trio `.component.ts`, `.component.html`, `.component.scss`.

### UI e Estilo

- O visual global usa `Nunito Sans` para corpo e `Cormorant Garamond` para titulos.
- Tokens globais atuais:
  - `--italian-green`
  - `--italian-red`
  - `--ink-soft`
  - `--paper`
- Priorize interfaces claras para cadastro, consulta e comparacao de registros.
- Evite texto explicativo excessivo dentro da interface; prefira labels, estados e feedbacks objetivos.
- Mantenha responsividade em formularios, listas, modais e visualizacao da arvore.

## Nomenclatura

Estado atual:

- Banco: mistura tabelas em portugues (`pessoas`, `usuarios`) com `Relationships`.
- Colunas de `pessoas`: portugues e `snake_case`.
- Campos de `Relationships`: ingles e `camelCase`.
- Frontend: mistura pastas `family-tree`, `familyTree` e `VisualizerTree`.
- Backend: controllers e routes em portugues para alguns recursos (`pessoasController`) e ingles para outros (`relationshipController`).

Guideline para novas alteracoes:

- Evite `_` em nomes de arquivos TypeScript novos.
- Para Angular, prefira o padrao CLI em `kebab-case` para pastas e arquivos de componentes.
- Para classes, componentes, services e types, use `PascalCase`.
- Para variaveis, funcoes, metodos e propriedades TypeScript, use `camelCase`.
- Para campos que representam diretamente colunas existentes do banco, preserve o nome retornado pela API ate haver uma camada de mapeamento definida.
- Nao introduza uma terceira convencao. Se for padronizar nomes existentes, faca em uma tarefa dedicada.

## Contratos Entre Frontend e Backend

- A API atualmente retorna objetos no formato do banco, como `nome`, `sobrenome`, `data_nascimento`, `observacoes`.
- O frontend deve tipar esses contratos nos services.
- Mudancas em payloads ou respostas exigem ajustes coordenados em:
  - Controller/rota do backend.
  - Interface do service no frontend.
  - Componentes consumidores.
- Evite transformar datas em formatos locais no contrato da API. Use ISO `YYYY-MM-DD` no transporte e formate apenas na UI.

## Qualidade e Verificacao

Antes de finalizar uma mudanca funcional, rode o que couber no escopo:

```bash
cd backend
npm run build
```

```bash
cd frontend
npm run build
npm test
```

Para mudancas de banco, valide tambem:

```bash
cd backend
npm run db:apply
```

Checklist recomendado:

- A alteracao compila.
- O fluxo principal foi testado manualmente.
- Entradas invalidas retornam erro claro.
- Estados de loading, sucesso e erro estao tratados na UI.
- Relacionamentos familiares continuam consistentes nos dois sentidos.
- Nenhuma URL da API foi hardcodada fora dos services/constants.

## Debitos Tecnicos Observados

Estes pontos nao impedem evolucao, mas devem guiar proximas melhorias:

- O README raiz esta mais proximo de um guia inicial do que da arquitetura atual.
- Existem credenciais fallback no codigo de configuracao; o ideal e depender de `.env` local e `.env.example` versionado.
- A convencao de rotas ainda nao esta estabilizada entre estilo REST e estilo acao.
- Ha nomes mistos em portugues/ingles e em `camelCase`/`kebab-case` nas pastas.
- Parte do frontend ainda chama URLs diretamente em componente; novas chamadas devem passar por services.
- O schema cria algumas colunas que nem todos os controllers manipulam diretamente, como cidades, livros e datas complementares.
- Ha arquivos `.txt` dentro de `backend/src/` que parecem tutoriais ou rascunhos; vale mover para documentacao ou remover em uma tarefa propria.

## Principios de Evolucao

- Faca mudancas pequenas e verificaveis.
- Preserve o dominio genealogico no backend, especialmente regras de parentesco.
- Prefira contratos explicitos a inferencias soltas entre frontend e backend.
- Atualize documentacao quando criar comando, rota, tabela ou fluxo novo.
- Ao encontrar inconsistencias historicas, registre e isole a correcao em vez de misturar refatoracao ampla com feature.
