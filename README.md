# Contentful RAG

An event-driven retrieval-augmented generation (RAG) reference implementation that connects Contentful to a vector-based knowledge store using AWS, OpenAI embeddings, and PostgreSQL with pgvector.

The project explores how enterprise content can become a reliable source of knowledge for AI applications without introducing a separate, manually maintained content repository.

## Motivation

Building a RAG pipeline is relatively straightforward. Keeping its knowledge accurate, current, and consistent with the underlying source system is a more interesting engineering problem.

Enterprise content is continuously published, updated, unpublished, and deleted. An AI application consuming that content must account for these lifecycle events rather than treating ingestion as a one-time operation.

This project explores:

- Event-driven content ingestion.
- Content lifecycle synchronization.
- Document chunking and embedding generation.
- Vector storage and semantic retrieval.
- Knowledge consistency between a CMS and a vector database.
- Retrieval quality, evaluation, and failure handling.

## Architecture

```mermaid
flowchart TD
    CMS[Contentful CMS]
    API[Amazon API Gateway]
    SQS[Amazon SQS]
    Lambda[AWS Lambda - Ingestion]
    OpenAI[OpenAI Embedding API]
    DB[(Neon PostgreSQL / pgvector)]
    Agent[AI Application / Agent]

    CMS -->|Lifecycle webhooks| API
    API --> SQS
    SQS --> Lambda
    Lambda -->|Generate embeddings| OpenAI
    OpenAI -->|Embedding vectors| Lambda
    Lambda -->|Persist or remove content| DB
    Agent -.->|Semantic retrieval| DB
    Agent -.->|Query embeddings| OpenAI
```

The ingestion layer is decoupled from the AI application. Contentful remains the source of truth, while PostgreSQL maintains a derived representation optimized for semantic retrieval.

The retrieval and agent layer represents the intended consumer of the ingestion pipeline and is being developed incrementally.

## Technology Stack

| Component              | Technology                    |
| ---------------------- | ----------------------------- |
| Language               | TypeScript                    |
| Runtime                | Node.js                       |
| Content management     | Contentful                    |
| API                    | Amazon API Gateway            |
| Messaging              | Amazon SQS                    |
| Compute                | AWS Lambda                    |
| Infrastructure as code | AWS SAM                       |
| Embedding model        | OpenAI text-embedding-3-small |
| Embedding dimensions   | 1536                          |
| Database               | Neon PostgreSQL               |
| Vector extension       | pgvector                      |

## Repository Structure

```text
rag-contentful/
├── aws/        # AWS infrastructure and ingestion services
├── agent/      # AI application and retrieval layer
└── README.md
```

The repository is organized as a lightweight monorepo, with independently managed packages for ingestion infrastructure and the AI application.

This separation allows ingestion and retrieval capabilities to evolve independently.

## Content Ingestion

The ingestion pipeline responds to content lifecycle events originating from Contentful.

### Publish

When an entry is published:

1. Contentful sends a webhook.
2. The event enters the ingestion pipeline.
3. Content is prepared for embedding generation.
4. Embeddings are generated using OpenAI.
5. Document and chunk records are persisted in PostgreSQL.

### Unpublish

When an entry is unpublished, its corresponding knowledge must no longer be available to downstream AI applications.

Unpublishing is treated as a knowledge lifecycle event rather than simply a content management operation.

### Updates and Deletions

Content updates, deletions, duplicate events, and out-of-order delivery introduce additional consistency requirements.

Handling these scenarios reliably is an important area of ongoing development.

## Architectural Decisions

### Contentful as the Source of Truth

The vector database is a derived knowledge store, not an independent content management system.

Contentful owns the authoritative content and its publication lifecycle.

### Asynchronous Ingestion

SQS decouples incoming webhook requests from embedding generation and database persistence.

This provides a foundation for independent processing, retries, failure isolation, and workload scaling.

### PostgreSQL and pgvector

PostgreSQL was selected because the ingestion pipeline requires more than vector similarity search.

It also needs to manage document identity, metadata, content lifecycle state, and relationships between documents and chunks.

Using pgvector allows relational and vector-based operations to coexist within the same database.

### Embedding Compatibility

Query and document embeddings must be generated using compatible embedding models.

Matching vector dimensions alone does not guarantee that embeddings occupy the same semantic space.

Embedding model identity and configuration are therefore important considerations when evolving the retrieval pipeline.

### Content Lifecycle Consistency

Event-driven systems must account for duplicate delivery and events arriving out of order.

Contentful lifecycle events can also share revision numbers. Revision comparison alone is therefore insufficient to determine the correct processing order.

The intended consistency model considers both revision information and lifecycle event precedence, with entry-level state to prevent stale events from reintroducing removed content.

### Retrieval Is Not Relevance

A vector database can return the nearest documents even when none are sufficiently relevant to the user's question.

Retrieval success must not be confused with answer correctness.

The retrieval layer will explore similarity thresholds, abstention, evidence quality, and evaluation-driven configuration.

## Local Development and Deployment

### Prerequisites

- Node.js and npm
- AWS CLI
- AWS SAM CLI
- An AWS account
- A Contentful space
- An OpenAI API key
- A PostgreSQL database with pgvector enabled

### Deploy the Ingestion Infrastructure

```bash
cd aws
npm install
sam build
sam deploy --guided
```

Configure the required application settings and credentials for your environment.

Once deployed, configure Contentful webhooks to send the appropriate content lifecycle events to the ingestion endpoint.

Never commit API keys, database connection strings, or webhook credentials to source control.

## Project Status

This is an actively developed engineering reference implementation, not a production-ready product.

### Implemented and Tested

- [x] AWS SAM infrastructure deployment
- [x] Event-driven ingestion pipeline
- [x] Contentful publish event processing
- [x] OpenAI embedding generation
- [x] PostgreSQL and pgvector persistence
- [x] Contentful unpublish event processing
- [x] End-to-end publish and unpublish testing

### Roadmap

- [ ] Comprehensive content lifecycle handling
- [ ] Idempotent event processing
- [ ] Out-of-order event protection
- [ ] Entry-level tombstone and lifecycle state management
- [ ] Semantic retrieval API
- [ ] Metadata-aware retrieval
- [ ] Configurable similarity thresholds
- [ ] Retrieval abstention and insufficient-evidence handling
- [ ] Golden evaluation dataset
- [ ] Precision and recall benchmarks
- [ ] Automated retrieval regression testing
- [ ] Operational observability
- [ ] Embedding model migration strategy

## Evaluation Strategy

A key objective of this project is to evaluate retrieval quality systematically rather than relying exclusively on manual testing.

The planned evaluation approach includes a golden dataset containing representative queries, expected source documents, irrelevant documents, and questions for which the knowledge base contains insufficient information.

Evaluation metrics will include:

| Metric                | Purpose                                                           |
| --------------------- | ----------------------------------------------------------------- |
| Precision@K           | Measure the relevance of retrieved results                        |
| Recall@K              | Measure coverage of relevant documents                            |
| Mean Reciprocal Rank  | Evaluate the ranking of the first relevant result                 |
| Abstention accuracy   | Evaluate whether the application recognizes insufficient evidence |
| Retrieval latency     | Measure retrieval performance                                     |
| Lifecycle consistency | Verify that stale or unpublished content is not retrieved         |

These measurements will inform retrieval configuration, architectural decisions, and regression testing as the implementation evolves.

## Related Work

This project builds on my exploration of retrieval-augmented generation from first principles.

- [RAG from Scratch](https://github.com/ybenjami/rag-from-scratch)
- [The RAG pipeline worked. So why couldn't I trust the results?](https://yaronbenjamin.com/writing/rag-pipeline-trust)
- [CMS Publishing Agent](https://github.com/ybenjami/cms-publishing-agent)

## Author

**Yaron Benjamin**

Software architect and founder of [Aionic Digital](https://aionicdigital.com/), working on applied AI, distributed systems, enterprise integrations, and platform architecture.

[Website](https://yaronbenjamin.com/) · [GitHub](https://github.com/ybenjami) · [LinkedIn](https://www.linkedin.com/in/ybenjami)
