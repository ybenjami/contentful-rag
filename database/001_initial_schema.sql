CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE documents (
    id TEXT PRIMARY KEY,
    entry_id TEXT NOT NULL,
    source TEXT NOT NULL,
    space_id TEXT NOT NULL,
    environment_id TEXT NOT NULL,
    content_type TEXT NOT NULL,
    locale TEXT NOT NULL,
    title TEXT NOT NULL,
    version BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'published',
    indexed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_document_status
        CHECK (status IN ('published', 'unpublished', 'deleted')),

    CONSTRAINT unique_document_identity
        UNIQUE (source, space_id, environment_id, entry_id, locale)
);
CREATE TABLE chunks (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    chunk_index INT NOT NULL,
    text TEXT NOT NULL,
    headings TEXT[] NOT NULL DEFAULT '{}',
    section TEXT,
    embedding VECTOR(1536) NOT NULL,
    embedding_model TEXT NOT NULL,
    dimensions INT NOT NULL,
    indexed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_document
        FOREIGN KEY (document_id)
        REFERENCES documents(id)
        ON DELETE CASCADE,

    CONSTRAINT unique_chunk_position
        UNIQUE (document_id, chunk_index),

    CONSTRAINT valid_dimensions
        CHECK (dimensions = 1536),

    CONSTRAINT valid_chunk_index
        CHECK (chunk_index >= 0)
);