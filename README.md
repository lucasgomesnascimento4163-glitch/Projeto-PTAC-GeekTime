# Projeto-PTAC-GeekTime

**Aluno:** Lucas Gomes do Nascimento
**Disciplinas:** PTAS3 (API) e PTAC4 (front) — IFMS 2026/02

GeekTime é um catálogo pessoal para organizar animes e mangás que o usuário está acompanhando.

**Funcionalidades**

- Cadastrar animes e mangás (chamados de **obras**).
- Registrar episódios ou capítulos acompanhados.
- Criar listas de favoritos.
- Avaliar obras e manter um histórico de notas.

**O problema que resolve:** dificuldade para lembrar onde parou e organizar uma coleção grande.

O repositório tem duas partes:

| Pasta | O que é |
| :--- | :--- |
| `backend/` | API REST (Node.js + Express + Prisma + MongoDB Atlas) |
| `frontend/` | Front em React + Vite que consome a API |

## Tecnologias

- **API:** Node.js 20.6+, Express 5, Prisma ORM, MongoDB Atlas, zod, cors
- **Front:** React 19, Vite

Arquitetura em camadas: `routes → controllers → services → models`.

```text
backend/
├── prisma/
│   ├── schema.prisma
│   └── seed.js        # dados de exemplo (>= 10 obras)
└── src/
    ├── server.js
    ├── config/        # cliente do Prisma
    ├── routes/v1/     # só mapeiam rota → controller
    ├── controllers/   # req/res, sem regra de negócio
    ├── services/      # regras de negócio
    ├── models/        # acesso ao banco (Prisma)
    ├── schemas/       # validação com zod
    ├── dtos/          # formato de saída (não vaza campos internos)
    └── middlewares/   # logger, valida, errorHandler
```

## Como rodar a API (setup)

Pré-requisito: **Node.js 20.6 ou superior** (o projeto usa `--env-file`).

```bash
git clone https://github.com/lucasgomesnascimento4163-glitch/Projeto-PTAC-GeekTime.git
cd Projeto-PTAC-GeekTime/backend

npm install
cp .env.example .env        # no Windows (cmd): copy .env.example .env
# edite o .env e preencha MONGODB_URI (veja "Acesso ao MongoDB Atlas")

npx prisma db push
npx prisma generate
npm run seed                # popula o banco com obras de exemplo
npm start
```

A API sobe em **http://localhost:3000** (base: `http://localhost:3000/api/v1`).

| Script | O que faz |
| :--- | :--- |
| `npm start` | Inicia a API |
| `npm run dev` | Inicia a API com `--watch` (reinicia ao salvar) |
| `npm run seed` | Insere as obras de exemplo no banco |

### Variáveis de ambiente

| Variável | Descrição |
| :--- | :--- |
| `MONGODB_URI` | String de conexão do MongoDB Atlas, incluindo o nome do banco (`ptas3`) |

O arquivo `.env` **nunca é commitado**. O modelo está em `backend/.env.example`.

## Acesso ao MongoDB Atlas (para correção)

A API roda no meu cluster do Atlas. Para conectar:

| Item | Valor |
| :--- | :--- |
| Cluster | `<<NOME-DO-CLUSTER>>` |
| Banco de dados | `ptas3` |
| Coleção | `obras` |
| Usuário (professor) | `<<USUARIO-DO-PROFESSOR>>` |
| Senha | `<<SENHA-DO-PROFESSOR>>` |

String de conexão para colocar no `.env`:

```env
MONGODB_URI="mongodb+srv://<<USUARIO-DO-PROFESSOR>>:<<SENHA-DO-PROFESSOR>>@<<NOME-DO-CLUSTER>>.mongodb.net/ptas3?retryWrites=true&w=majority"
```

**Rede:** o IP do professor foi liberado em *Network Access* no Atlas (`<<IP-DO-PROFESSOR>>`).

## Contrato da API (v1)

**Base:** `http://localhost:3000/api/v1` · **Recurso:** `/obras`

| Verbo | Rota | Corpo enviado | Resposta de sucesso | Erros |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/api/v1/obras?page=1&limit=10&sort=-nota&q=termo` | — | `200` · `{ data: [...], meta: { total, page, limit, totalPages } }` | — |
| GET | `/api/v1/obras/favoritas` | — | `200` · `{ data: [...], meta: { total, page, limit, totalPages } }` | — |
| GET | `/api/v1/obras/:id` | — | `200` · DTO da obra | `404` |
| POST | `/api/v1/obras` | `{ titulo, tipo, totalUnidades?, progresso?, favorito?, nota? }` | `201` · DTO criado | `400` (zod), `409` |
| PUT | `/api/v1/obras/:id` | `{ titulo?, tipo?, totalUnidades?, progresso?, favorito?, nota? }` | `200` · DTO atualizado | `400`, `404`, `409` |
| DELETE | `/api/v1/obras/:id` | — | `204` · sem corpo | `404` |

### Parâmetros da listagem

| Parâmetro | Padrão | Descrição |
| :--- | :--- | :--- |
| `page` | `1` | Página atual |
| `limit` | `10` | Itens por página (máximo `100`) |
| `sort` | `id` | Campo de ordenação. Prefixo `-` = decrescente. Campos aceitos: `titulo`, `tipo`, `totalUnidades`, `progresso`, `favorito`, `nota` (ex.: `-nota`) |
| `q` | — | Busca por trecho do título |
| `tipo` | — | Filtra por `anime` ou `manga` |

### Recurso `Obra` (DTO de saída)

| Campo | Tipo | Regra de validação (zod) |
| :--- | :--- | :--- |
| `id` | string (ObjectId, 24 hex) | Gerado pelo MongoDB (`_id`). É usado na URL do PUT/DELETE |
| `titulo` | string | Obrigatório, sem espaços nas pontas, não pode repetir entre obras ativas (`409`) |
| `tipo` | `"anime"` \| `"manga"` | Obrigatório |
| `totalUnidades` | inteiro positivo \| `null` | Opcional. Total de episódios/capítulos |
| `progresso` | inteiro ≥ 0 | Padrão `0`. Não pode passar de `totalUnidades` (`400`) |
| `favorito` | boolean | Padrão `false` |
| `nota` | inteiro de 1 a 10 \| `null` | Opcional. Cada mudança de nota entra no `historico` |
| `historico` | `[{ nota, data }]` | Somente leitura. Preenchido pela API |

O DTO **não expõe** campos internos (`deletedAt`, `__v`, etc.).

### Garantias do contrato

- **CORS** liberado para `http://localhost:5173` (origem do front).
- **Envelope `{ data, meta }`** nas listas. O front lê `data` e usa `meta.total` na paginação.
- **Erros em formato único** `{ type, message, details? }` (veja abaixo).
- **DTO na saída:** nada de campos internos vazando.
- **`id` = `_id` do MongoDB** (24 caracteres hexadecimais).
- **Versionamento** em `/api/v1`.
- **Camadas** `routes → controllers → services → models`: a rota não tem regra de negócio, o controller não acessa banco nem arquivos, o model não conhece `req`/`res`.
- **Soft delete:** o `DELETE` apenas marca `deletedAt`; os `GET` nunca devolvem obras marcadas. Deletar uma obra inexistente ou já removida retorna `404`. Para apagar definitivamente (uso interno), existe `DELETE /obras/:id?force=true`.

### Formato de erro

```json
{
  "type": "validation_error",
  "message": "Dados inválidos",
  "details": { "titulo": ["titulo é obrigatório"] }
}
```

| Status | `type` | Quando acontece |
| :--- | :--- | :--- |
| `400` | `validation_error` | Corpo inválido (zod), JSON malformado, progresso acima do total |
| `404` | `not_found` | Obra inexistente, já removida ou id inválido; rota inexistente |
| `409` | `conflict` | Título já cadastrado |
| `500` | `internal_error` | Erro inesperado (sem detalhes internos na resposta) |

`details` só aparece quando há detalhes (ex.: erros por campo da validação).

## Exemplos com `curl`

```bash
# Listar (página 1, 5 itens, ordenado pela maior nota, buscando "dragon")
curl "http://localhost:3000/api/v1/obras?page=1&limit=5&sort=-nota&q=dragon"

# Buscar uma obra pelo id
curl http://localhost:3000/api/v1/obras/<ID>

# Criar (201)
curl -X POST http://localhost:3000/api/v1/obras \
  -H "Content-Type: application/json" \
  -d '{ "titulo": "Naruto", "tipo": "anime", "totalUnidades": 220, "progresso": 10 }'

# Atualizar (200): marcar como favorita e avançar o progresso
curl -X PUT http://localhost:3000/api/v1/obras/<ID> \
  -H "Content-Type: application/json" \
  -d '{ "favorito": true, "progresso": 11 }'

# Remover (204)
curl -X DELETE http://localhost:3000/api/v1/obras/<ID>

# Corpo inválido (400, formato { type, message, details })
curl -X POST http://localhost:3000/api/v1/obras \
  -H "Content-Type: application/json" \
  -d '{ "titulo": "", "tipo": "filme" }'
```

**Teste do CORS pelo navegador:** com o front aberto em `http://localhost:5173`, abra o console e rode:

```js
fetch('http://localhost:3000/api/v1/obras').then(r => r.json()).then(console.log)
```

Não deve aparecer erro de "blocked by CORS".

## Seed

O comando `npm run seed` (arquivo `backend/prisma/seed.js`) **apaga a coleção `obras`** e grava **12 obras** de exemplo (7 animes e 5 mangás, com favoritas, notas e histórico) no banco `ptas3`. Pode ser rodado de novo a qualquer momento. Rode depois do `npx prisma db push`.

## Como o front do PTAC4 consome a API

O front (`frontend/`) é um React + Vite e consome esta API **sem adaptação**:

- **Base URL:** `http://localhost:3000/api/v1` (constante `BASE_URL` em `frontend/src/api.js`).
- **Recurso:** `/obras`.
- **Origem do front:** `http://localhost:5173` (a mesma liberada no CORS).
- **Listas:** o front lê o array em `data` e usa `meta.total` / `meta.totalPages` para a paginação (10 obras por página).
- **Campos usados:** `id`, `titulo`, `tipo`, `totalUnidades`, `progresso`, `favorito`, `nota`, `historico`.
- **Identificador:** o `id` (ObjectId de 24 hex) vai na URL do `PUT` e do `DELETE`.
- **Erros:** o front mostra o campo `message` da resposta na tela.

| Ação na tela | Chamada |
| :--- | :--- |
| Aba **Todos** | `GET /obras` |
| Aba **Animes** / **Mangás** | `GET /obras?tipo=anime` / `GET /obras?tipo=manga` |
| Aba **Favoritas** | `GET /obras/favoritas` |
| **Nova obra** | `POST /obras` |
| **Editar**, **+1**, ★ (favoritar) | `PUT /obras/:id` |
| **Excluir** | `DELETE /obras/:id` |

### Rodando o front

Com a API no ar (terminal 1), em outro terminal:

```bash
cd Projeto-PTAC-GeekTime/frontend
npm install
npm run dev        # abre em http://localhost:5173
```

## Observações

- Se o contrato mudar (ex.: formato do envelope ou dos erros), esta documentação será atualizada, porque o front depende dele.
- Nenhum `.env` é versionado; `node_modules/`, `dist/` e `.env` estão no `.gitignore`.