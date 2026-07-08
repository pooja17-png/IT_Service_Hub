# Backend Module: AI / RAG Engine (`app/services/ai/`)

The AI assistant is a **closed-domain, retrieval-augmented QA engine**. It answers *only*
from the company's own published content and **refuses** — rather than hallucinating —
when the evidence is weak. It runs **in-process** (no separate service) and is
**fail-soft**: with no LLM API key and no Postgres it still works, using an offline
extractive provider, hashing embeddings, and numpy vector search. That offline mode is how
the test suite and the laptop demo run.

**Directory**

```
app/services/ai/
├── __init__.py       # public surface: AIService, IngestionService, AIAnalyticsService, get_llm_provider
├── ingestion.py      # content → chunks → embeddings → vector store
├── chunking.py       # text splitting (paragraph → sentence → word)
├── embeddings.py     # sentence-transformers embedder + hashing fallback
├── retriever.py      # query → top-K relevant chunks (above a score floor)
├── graph.py          # the LangGraph RAG pipeline (retrieve→grade→generate→cite→…)
├── prompts.py        # grounded prompt + system prompt + refusal markers
├── providers/        # LLM provider abstraction
│   ├── base.py       #   LLMProvider protocol + message/completion types
│   ├── factory.py    #   config-driven provider selection (fail-soft)
│   ├── gemini.py     #   Google Gemini provider (the wired real provider)
│   └── offline.py    #   extractive, keyless fallback provider
├── memory.py         # durable conversation memory
├── service.py        # AIService — orchestrates everything for /ai/ask
└── analytics.py      # AIAnalyticsService — the admin AI dashboard
```

Related: models in `app/models/ai.py`, schemas in `app/schemas/ai.py`, vector queries in
`app/repositories/ai.py`, endpoints in `app/api/v1/endpoints/ai.py`, settings in the `AI__`
group (see [BACKEND_CORE.md](../modules/BACKEND_CORE.md)).

---

## 1. The pipeline at a glance

```
                    ┌─────────── ingestion (offline, on publish/reindex) ───────────┐
 published content →│ chunk_text → embed_batch → AIDocumentChunk rows (vector store) │
                    └───────────────────────────────────────────────────────────────┘

 question ─► RETRIEVE ─► GRADE ─┬─ sufficient ─► GENERATE ─► CITE ─► FOLLOWUPS ─► answer
                                │
                                └─ weak ────────► REFUSE ──────────────────────► "I don't
                                                                                  have enough
                                                                                  information…"
```

**Three independent anti-hallucination gates** mean the LLM is never asked to answer on thin
evidence:

1. **Retrieval floor** — chunks below `AI__RETRIEVAL_MIN_SCORE` (0.25) are dropped.
2. **Grade gate** — if the best chunk scores below `AI__MIN_CONFIDENCE` (0.35), the graph
   routes to **refuse** and the LLM is never called.
3. **System prompt** — instructs the model to answer only from the provided context and to
   emit the exact refusal sentence otherwise.

---

## 2. Ingestion — building the knowledge (`ingestion.py`)

`IngestionService` turns published content into vector rows. Only `PUBLISHED` items are
ingested; unpublishing/archiving/deleting purges them (this is what `ContentService`'s
`_sync_ai_index` triggers).

- `reindex_all()` — rebuild the whole store across all four source types
  (`article`, `video`, `newsletter`, `alert`). Returns `IngestResult(sources, chunks)`.
- `ingest_source(source_type, source_id)` — (re)index one item; removes it if not published.
- `remove_source(...)`, `store_size()`.

**Flow:** each entity is broken into `SourceSegment`s — a lead segment (`title` + `summary`)
plus body; **videos emit one segment per transcript line** with the timecode as its
`locator` (for deep-linking). Each segment is chunked, all chunk texts are embedded in one
batch, and the rows are written atomically via `replace_source` (delete-then-insert, so
re-ingest is idempotent).

### Chunking (`chunking.py`)

`chunk_text(text, chunk_size=800, overlap=120)` (defaults from `AI__CHUNK_SIZE` /
`AI__CHUNK_OVERLAP`). Pure, dependency-free. Splits coarsest-first — paragraph → sentence →
(last resort) hard word split — then greedily packs units up to `chunk_size`, seeding each
new chunk with an overlap tail of the previous one so context isn't lost at boundaries.

### Embeddings (`embeddings.py`)

`EmbeddingModel` protocol (`dimension`, `embed`, `embed_batch`), with two implementations:

- **`SentenceTransformerEmbedder`** — the real model, lazily loaded. Default
  `sentence-transformers/all-MiniLM-L6-v2`, dimension **384**, L2-normalized.
- **`HashingEmbedder`** — deterministic offline/CI fallback (MD5-bucketed tokens,
  L2-normalized). Not semantically strong, but self-consistent for end-to-end tests.

`get_embedder()` (cached singleton) tries the real model and **falls back to hashing** on
any load error, logging a warning. → With no model weights available, the engine still runs.

> **Changing the embedding model changes `embedding_dimension`, which sizes the pgvector
> column — so it requires a database migration.**

---

## 3. Vector storage (`models/ai.py` + `repositories/ai.py`)

The store is the `AIDocumentChunk` table. The embedding column is portable:

```python
EmbeddingColumn = types.JSON().with_variant(Vector(settings.ai.embedding_dimension), "postgresql")
```

- On **Postgres** it's a native pgvector `vector(384)` column (indexable KNN).
- On **SQLite/other** it's a JSON float array.

`AIDocumentChunkRepository.search(embedding, top_k, source_types)` dispatches on dialect:

- **`_search_pgvector`** — uses pgvector's cosine-distance operator (`<=>`), `similarity =
  1 − distance`, ordered ascending, riding the index.
- **`_search_numpy`** — loads candidates, computes cosine similarity with numpy (the
  SQLite/test path).

Both return `(chunk, score)` with score clamped to `[0, 1]`. The same code path works in
prod and tests — only the backend differs.

---

## 4. Retrieval (`retriever.py`)

`Retriever.retrieve(query, top_k=6, min_score=0.25, source_types=None)`
(defaults from `AI__RETRIEVAL_TOP_K` / `AI__RETRIEVAL_MIN_SCORE`):

- embeds the query, calls the repository `search`, and **keeps only chunks scoring ≥ the
  floor**, best-first. A weak or off-topic query correctly returns few or zero chunks
  rather than padding with noise — the first anti-hallucination gate.
- `source_types` (the request `scope`) restricts retrieval to specific content types.

Each result is a `RetrievedChunk(chunk_id, source_type, source_id, source_title, content,
locator, score)`.

---

## 5. The LangGraph pipeline (`graph.py`)

`RAGPipeline` builds and compiles a `langgraph.StateGraph` once and reuses it. State
(`_State`) threads `question`, `history`, `chunks`, `sufficient`, `answer`, `citations`,
`confidence`, `followups`, `provider` through the nodes.

| Node | Does |
|---|---|
| `retrieve` | Calls the retriever for the question (+ scope) |
| `grade` | Sets `sufficient = chunks exist and top score ≥ AI__MIN_CONFIDENCE`. **The gate.** |
| `generate` | Builds the grounded prompt, prepends conversation history, calls the provider |
| `cite` | Parses `[n]` references, builds `Citation`s (snippet = first 240 chars), computes confidence |
| `refuse` | Emits the fixed "I don't have enough information…" message, no citations |
| `followups` | Suggests up to 3 follow-up questions (heuristic for offline provider, LLM otherwise) |

**Edges:** `START → retrieve → grade`; `grade` conditionally routes to `generate` (when
sufficient) or `refuse`; `generate → cite → followups → END`; `refuse → END`.

**Confidence** is a blended score: `0.6·top + 0.3·mean(top-3) + 0.1·corroboration`, capped
at 0.99. `RAGPipeline.run(...)` returns a `RAGResult` with `answer`, `confidence`,
`answered`, `low_confidence`, `citations`, `chunks`, `followups`, `top_score`, `provider`.

### Prompts (`prompts.py`)

- `SYSTEM_PROMPT` — strict closed-domain instruction: answer **only** from context; if the
  answer isn't there, reply exactly *"I don't have enough information in the knowledge base
  to answer that."*; cite sources as `[1]`, `[2]`; decline unrelated questions.
- The grounded prompt wraps context and question in explicit markers
  (`<<<CONTEXT … CONTEXT>>>`, `<<<QUESTION … QUESTION>>>`). The **offline provider parses
  these same markers**, so one prompt drives both the real and offline paths identically.

---

## 6. Providers (`providers/`)

A thin abstraction so switching LLM vendors is a config change, not a code change.

- **`base.py`** — `LLMProvider` protocol: `name` + async `complete(*, system, messages,
  temperature, max_output_tokens) -> LLMCompletion`. `LLMMessage(role, content)`.
- **`factory.py`** — `get_llm_provider()` (cached). **Fail-soft selection:**
  1. If the active provider has no credentials → `OfflineExtractiveProvider`.
  2. `match settings.ai.provider`: `GEMINI` → `GeminiProvider`. Other enum values are
     declared extension points that currently fall back to offline.
  3. Any construction error → offline.
- **`gemini.py`** — `GeminiProvider` using the `google-genai` SDK (async
  `generate_content`). Selected by `AI__PROVIDER=gemini` + `AI__GEMINI_API_KEY`.
- **`offline.py`** — `OfflineExtractiveProvider` (`name="offline"`). The keyless default: it
  parses the grounding context out of the prompt, ranks context sentences by overlap with
  the question, and returns the best few sentences verbatim — it **never invents**, and if
  there's no context it says so.

### Selecting a provider

| Setting | Effect |
|---|---|
| `AI__PROVIDER` | `gemini` \| `openai` \| `azure-openai` \| `claude` \| `ollama` — only `gemini` is wired today; others degrade to offline |
| `AI__GEMINI_API_KEY` / `AI__GEMINI_MODEL` | Gemini credentials (model default `gemini-1.5-pro`) |
| (per-provider keys) | `AI__OPENAI_API_KEY`, `AI__AZURE_OPENAI_*`, `AI__CLAUDE_API_KEY`, `AI__OLLAMA_BASE_URL` — reserved for when those providers are implemented |
| `AI__TEMPERATURE` / `AI__MAX_OUTPUT_TOKENS` / `AI__TIMEOUT_SECONDS` | Generation controls |

If `FEATURES__ENABLE_AI=false`, the assistant is disabled entirely; if it's on but the
provider has no key, the engine serves grounded **offline** answers.

---

## 7. Memory & orchestration

### `ConversationMemory` (`memory.py`)

Durable conversation memory over `AIConversation`/`AIMessage` (survives restarts, works
across workers). `get_or_create` (titles a new conversation from the first question),
`history` (returns the last `AI__MEMORY_WINDOW` = 6 turns), `record_user`,
`record_assistant`. Only prior **text** is fed back — never prior citations/chunks — so each
turn re-grounds against the *current* corpus.

### `AIService` (`service.py`) — the entry point for `/ai/ask`

Composes the retriever, provider, `RAGPipeline`, memory, and the query log.
`ask(question, *, user, conversation_id=None, scope=None) -> AIAnswer`:

1. get-or-create the conversation, load history, record the user turn;
2. run the pipeline (with history + scope);
3. assemble the `AIAnswer` envelope — sources from citations, plus related
   articles/videos; if the answer is refused or low-confidence, attach guidance and set
   `can_raise_ticket = True`;
4. record the assistant turn and append an `AIQueryLog` row (question, confidence,
   answered, top score, response time, provider).

---

## 8. Analytics (`analytics.py`)

`AIAnalyticsService.overview()` reads the append-only `AIQueryLog` to power the admin AI
dashboard (`GET /ai/analytics`, behind `analytics:read`): totals, answer rate, average
confidence/latency, popular questions, failed/low-confidence questions, and
**knowledge gaps** (questions that were refused because retrieval was weak — i.e. content
the KB is missing), plus the vector store size.

---

## 9. API surface (`api/v1/endpoints/ai.py`)

| Method | Path | Auth | Request → Response |
|---|---|---|---|
| POST | `/api/v1/ai/ask` | Auth? (anonymous allowed) | `AskRequest{question 3–1000, conversation_id?, scope?}` → `AIAnswer` |
| GET | `/api/v1/ai/conversations/{id}` | Auth? | → `AIConversationRead` (404 if missing) |
| POST | `/api/v1/ai/reindex` | Perm:`content:manage` | → `ReindexResult{sources, chunks, store_size}` |
| GET | `/api/v1/ai/analytics` | Perm:`analytics:read` | → `AIAnalyticsOverview` |

**`AIAnswer`** (the flagship response): `conversation_id`, `message_id`, `question`,
`answer`, `confidence`, `answered`, `low_confidence`, `sources[]` (ref/type/id/title/
locator/score/snippet), `related_articles[]`, `related_videos[]`, `followups[]`,
`can_raise_ticket`, `guidance?`, `provider`, `response_ms`.

---

## 10. Operating the engine

- **Reindex after bulk content changes:** `POST /api/v1/ai/reindex` (admin) or run a seeder
  that reindexes (`scripts/seed_demo.py`).
- **Enable a real LLM:** set `AI__PROVIDER=gemini` and `AI__GEMINI_API_KEY=…` (and keep
  `FEATURES__ENABLE_AI=true`). No code change.
- **Run fully offline (demo/CI/tests):** leave the provider keyless — the engine uses the
  offline provider + hashing embeddings + numpy search. No network, no Postgres, no key.
- **Change the embedding model:** update `AI__EMBEDDING_MODEL`/`AI__EMBEDDING_DIMENSION`
  **and create a migration** (the pgvector column is sized by the dimension), then reindex.

---

## Related

- [BACKEND_CORE.md](../modules/BACKEND_CORE.md) — the `AI__` settings group
- [BACKEND_SERVICES.md](../modules/BACKEND_SERVICES.md) — how `ContentService` triggers reindexing on publish
- [DATABASE_AND_MIGRATIONS.md](../modules/DATABASE_AND_MIGRATIONS.md) — the AI tables migration
