# Contentful RAG

An event-driven retrieval-augmented generation (RAG) reference implementation that connects Contentful to a vector-based knowledge store using AWS, OpenAI embeddings, and PostgreSQL with pgvector.

The project explores how enterprise content can become a continuously maintained source of knowledge for AI applications, without introducing a separate, manually managed content repository. It implements both traditional RAG and model-directed agentic retrieval, along with a custom evaluation harness for comparing their quality and execution characteristics.

## Motivation

Building a basic RAG pipeline is relatively straightforward. Keeping its knowledge accurate, current, and consistent with the underlying source system is a more interesting engineering problem.

Enterprise content is continuously published, updated, and unpublished. An AI application consuming that content must account for these lifecycle events rather than treating ingestion as a one-time operation. It must also distinguish semantic relevance from sufficient evidence and measure whether generated answers remain grounded in that evidence.

This project explores three related concerns: knowledge lifecycle management, retrieval and generation architecture, and evaluation-driven AI engineering.

## Architecture

### Knowledge Ingestion

```mermaid
flowchart TD
    CMS[Contentful CMS] -->|Publish / unpublish webhooks| API[Amazon API Gateway]
    API --> SQS[Amazon SQS]
    SQS --> Lambda[AWS Lambda - Ingestion]
    SQS -->|Exhausted retries| DLQ[Dead-letter queue]
    Lambda -->|Publish| Chunk[Content-aware chunking]
    Chunk --> Emb[OpenAI Embeddings]
    Emb -->|Vectors| Persist[Transactional persistence]
    Persist --> DB[(Neon PostgreSQL / pgvector)]
    Lambda -->|Unpublish| Remove[Revision-aware removal]
    Remove --> DB
```

The ingestion layer is decoupled from the AI application. Contentful remains the source of truth, while PostgreSQL maintains a derived representation optimized for semantic retrieval.

### Traditional and Agentic RAG

```mermaid
flowchart TD
    Q[User question] --> T[Traditional RAG]
    Q --> A[Agentic RAG]
    T -->|Original query| R[Shared retrieval service]
    A --> M[LLM - Tool selection]
    M -->|Model-formulated query| R
    R --> E[OpenAI query embeddings]
    E --> V[Cosine distance search]
    V <--> DB[(Neon PostgreSQL / pgvector)]
    V -->|Ranked chunks| T
    V -->|Tool results| M
    T --> C[Context augmentation]
    C --> G[LLM generation]
    M -->|Answer or abstain| X[Agentic execution result]
    G --> Y[Traditional execution result]
    X --> O[Common execution contract]
    Y --> O
```

Both approaches share the same embedding model and vector search implementation. Traditional RAG uses application-controlled retrieval and context construction. Agentic RAG allows the model to formulate search queries and request additional searches within application-defined execution limits. The initial tool invocation is mandatory; subsequent searches are model-directed.

## Technology Stack

| Component | Technology |
| --- | --- |
| Language / runtime | TypeScript / Node.js 24 |
| Content management | Contentful |
| API and messaging | Amazon API Gateway / Amazon SQS |
| Compute and infrastructure | AWS Lambda / AWS SAM |
| Embedding model | OpenAI `text-embedding-3-small` (1536 dimensions) |
| Database / vector extension | Neon PostgreSQL / pgvector |
| AI orchestration | Vercel AI SDK |
| Generation model | `gpt-4.1-mini` |
| Evaluation model | `gpt-4.1` |
| Schema validation | Zod |

## Repository Structure

```text
rag-contentful/
├── aws/                  # Infrastructure and ingestion services
├── database/             # PostgreSQL schema and migrations
├── agent/                # Retrieval, generation and evaluation
│   └── src/
│       ├── embedding/
│       ├── retrieval/
│       ├── generation/
│       ├── rag/
│       ├── tools/
│       └── evaluations/
└── README.md
```

The repository is organized as a lightweight monorepo with independently managed ingestion and AI application packages.

## Content Ingestion

On publication, a Contentful webhook enters the asynchronous ingestion pipeline. The Lambda prepares content-aware chunks, generates embeddings, validates their dimensionality and numerical values, and transactionally persists documents and chunks in PostgreSQL.

FAQ entries are represented as question-and-answer chunks, with separate documents for each indexed locale. Documents retain source identity, content type, locale, and revision metadata; chunks retain text, vector data, and embedding configuration.

On unpublication, the corresponding indexed documents and chunks are removed without generating new embeddings. Publish and unpublish processing have been smoke-tested against deployed AWS infrastructure.

## Architectural Decisions

### Contentful as the Source of Truth

The vector database is a derived knowledge store, not an independent content management system. Contentful owns the authoritative content and its publication lifecycle.

### Asynchronous Ingestion

SQS decouples incoming webhook requests from embedding generation and database persistence, providing a foundation for independent processing, retries, failure isolation, and workload scaling.

### Content-Aware Chunking

Structured CMS content provides semantic boundaries that arbitrary text splitting may discard. The current implementation preserves each FAQ's question and answer together. Long-form content requires different chunking strategies and is outside the current scope.

### PostgreSQL and pgvector

The ingestion pipeline requires more than vector similarity search: document identity, metadata, lifecycle operations, and relationships between documents and chunks also matter. PostgreSQL allows relational and vector operations to coexist within the same database.

### Embedding Compatibility

Query and document embeddings must occupy compatible semantic spaces. Matching vector dimensions alone does not establish compatibility. The retrieval implementation uses the same embedding model as ingestion and filters indexed chunks by model identity.

### Content Lifecycle Consistency

Revision-aware document replacement and removal help protect against some stale events. However, Contentful publish and unpublish events can share revision numbers, and physical deletion removes the state needed to reject a subsequent stale publication. Complete out-of-order event protection, tombstones, and lifecycle reconciliation remain future work.

### Retrieval Is Not Evidence Sufficiency

A nearest-neighbor search can return documents even when none contains the answer. Semantic similarity is a ranking signal, not a calibrated probability of correctness. The application distinguishes relevant knowledge from supporting evidence and instructs the model to abstain when evidence is insufficient.

### Bounded Agency and Grounding

The agent controls query formulation and optional subsequent searches. The application controls retrieval configuration, mandatory initial tool selection, and the generation-step budget. Retrieved CMS content is treated as data, not trusted instructions. These controls reduce risk but do not guarantee a grounded answer.

## Evaluation Strategy

A lightweight custom evaluation harness executes both RAG strategies against a shared golden dataset. The dataset distinguishes relevant documents from documents containing supporting evidence, as well as answerable and unanswerable questions.

```mermaid
flowchart TD
    D[Golden dataset] --> T[Traditional RAG]
    D --> A[Agentic RAG]
    T --> R[Normalized execution results]
    A --> R
    D --> P[Deterministic retrieval evaluator]
    D --> J[LLM-as-a-judge]
    R --> P
    R --> J
    R --> S[Execution telemetry]
    P --> F[Evaluation report]
    J --> F
    S --> F
```

| Metric | Evaluation mechanism |
| --- | --- |
| Document-level precision, recall, F1 | Deterministic set-based calculation |
| Answer correctness | Structured LLM judgment against reference answer |
| Faithfulness | Structured LLM judgment against retrieved evidence |
| Abstention accuracy | Structured LLM judgment against expected answerability |
| Locale adherence | Structured LLM judgment against expected response locale |
| End-to-end latency, retrieval calls, generation steps, generation tokens | Application and SDK telemetry |

The judge receives the question, expected answer and answerability, actual answer, retrieved text, and expected locale. Strategy identifiers, retrieval similarity scores, and performance telemetry are excluded to reduce evaluation bias. Undefined retrieval metrics are represented as null and excluded from the corresponding averages.

### Preliminary Results

One exploratory run evaluated eight development cases per strategy against a small corpus containing two localized representations of the same FAQ.

| Metric | Traditional RAG | Agentic RAG |
| --- | ---: | ---: |
| Mean retrieval precision | 75% | 75% |
| Mean retrieval recall | 100% | 100% |
| Mean retrieval F1 | 0.75 | 0.75 |
| Answer correctness | 8/8 | 6/8 |
| Faithfulness | 8/8 | 6/8 |
| Abstention accuracy (all cases) | 8/8 | 6/8 |
| Locale adherence | 8/8 | 8/8 |
| Correctly handled unanswerable questions | 3/3 | 1/3 |
| Mean end-to-end latency | 1,606 ms | 2,161 ms |
| Retrieval calls | 8 | 8 |
| Generation steps | 8 | 16 |
| Total generation tokens | 2,002 | 5,389 |

The agentic implementation consumed approximately 2.7 times as many generation tokens while achieving identical document-level retrieval metrics. In two cases, it supplied factually correct information that was not supported by retrieved knowledge, despite mandatory retrieval and explicit grounding instructions.

These observations illustrate that mandatory tool invocation does not guarantee grounding, and identical retrieval metrics can conceal generation regressions. Multilingual retrieval experiments also showed that relevant documents can receive substantially different similarity scores depending on query language.

**Experiment limitations:** The corpus is small, each case was executed once in the reported run, prompts and evidence representations differ between strategies, and the judging model has not been calibrated against human annotations. Recall excludes cases with no relevant documents. Generation token totals exclude query embeddings and judging calls. These results are exploratory, not evidence that traditional RAG is universally superior to agentic RAG.

## Local Development and Deployment

### Prerequisites

- Node.js 24 and npm
- AWS CLI, AWS SAM CLI, and an AWS account
- Contentful space with a compatible FAQ content model (`name`, `question`, `answer`)
- OpenAI API key
- PostgreSQL database with pgvector enabled

### Database

Apply the schema migration under `database/migrations/` to initialize the document and chunk tables.

### Deploy the Ingestion Infrastructure

```bash
cd aws
npm install
sam build
sam deploy --guided
```

Supply the required OpenAI API key and database connection string at deployment. Do not save secret parameter values in `samconfig.toml` or commit them to source control.

Configure Contentful publish and unpublish webhooks to target the deployed ingestion endpoint (`/webhook/contentful`). Secure the endpoint before connecting it to live traffic; an unauthenticated webhook must not be left publicly accessible.

### Run Retrieval and Evaluations

From the repository root:

```bash
cd agent
npm install
```

Create an untracked `agent/.env` file:

```dotenv
OPENAI_API_KEY=<your-openai-api-key>
DATABASE_URL=<your-postgresql-connection-string>
```

Use TLS with hostname verification (`sslmode=verify-full`) and preferably read-only database credentials for retrieval. Update the golden dataset with document IDs and expected answers from your own indexed corpus.

```bash
npm run typecheck
npm run dev
```

The evaluation runner invokes both strategies and reports retrieval, generation, and execution metrics. Running it incurs embedding, generation, and judge API usage.

## Project Status and Limitations

This is an engineering reference implementation, not a production-ready product.

### Implemented

- [x] Deployed AWS ingestion pipeline with publish and unpublish smoke tests
- [x] Content-aware FAQ chunking and multilingual vector representation
- [x] Embedding validation and transactional persistence
- [x] Semantic retrieval with pgvector
- [x] Traditional and bounded agentic RAG
- [x] Common execution instrumentation
- [x] Golden dataset and deterministic retrieval metrics
- [x] Structured LLM-as-a-judge evaluation
- [x] Automated exploratory comparison

### Future Exploration

- Webhook authentication, comprehensive failure testing, and lifecycle reconciliation
- Entry-level tombstones and complete out-of-order event protection
- Long-form chunking, hybrid retrieval, and reranking
- Locale-aware retrieval, fallback policy, and similarity threshold calibration
- Evidence sufficiency and source citation validation
- Larger held-out evaluation datasets, repeated trials, and judge calibration
- Production observability, connection management, and embedding migration strategy

## Related Work

This project builds on my exploration of retrieval-augmented generation from first principles.

- [RAG from Scratch](https://github.com/ybenjami/rag-from-scratch)
- [The RAG pipeline worked. So why couldn't I trust the results?](https://yaronbenjamin.com/writing/rag-pipeline-trust)
- [CMS Publishing Agent](https://github.com/ybenjami/cms-publishing-agent)

## Author

**Yaron Benjamin**

Software architect and founder of [Aionic Digital](https://aionicdigital.com/), working on applied AI, distributed systems, enterprise integrations, and platform architecture.

[Website](https://yaronbenjamin.com/) · [GitHub](https://github.com/ybenjami) · [LinkedIn](https://www.linkedin.com/in/ybenjami)
