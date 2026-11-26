import pg from "pg";
import type { EmbeddedChunk } from "../types/types.js";

const { Client } = pg;

const MODEL = "text-embedding-3-small";
const DIMENSIONS = 1536;

/**
 * Persist the latest indexed representation of each localized document.
 *
 * A document and its associated chunks constitute an atomic unit
 * of knowledge replacement.
 *
 * Duplicate and stale document versions are ignored.
 */
const persistInVectorDb = async (
  embeddedChunks: EmbeddedChunk[],
): Promise<void> => {
  if (embeddedChunks.length === 0) {
    return;
  }

  const documents = groupByDocument(embeddedChunks);

  const db = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await db.connect();

    for (const [documentId, chunks] of documents) {
      await db.query("BEGIN");

      try {
        const accepted = await persistDocument(chunks[0]!, db);

        if (!accepted) {
          await db.query("COMMIT");

          console.log("Skipping stale or duplicate document", {
            documentId,
            version: chunks[0]!.metadata.documentVersion,
          });

          continue;
        }

        await deletePreviousVersions(documentId, db);

        for (const chunk of chunks) {
          await persistChunk(chunk, db);
        }

        await db.query("COMMIT");

        console.log("Document indexed successfully", {
          documentId,
          version: chunks[0]!.metadata.documentVersion,
          chunkCount: chunks.length,
          embeddingModel: MODEL,
        });
      } catch (error) {
        try {
          await db.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Transaction rollback failed", rollbackError);
        }

        console.error("Document persistence failed", {
          documentId,
          error,
        });

        throw error;
      }
    }
  } finally {
    await db.end();
  }
};

/**
 * Validate embeddings and group chunks by logical document.
 */
function groupByDocument(
  embeddedChunks: EmbeddedChunk[],
): Map<string, EmbeddedChunk[]> {
  const documents = new Map<string, EmbeddedChunk[]>();

  for (const chunk of embeddedChunks) {
    if (
      chunk.embeddingModel !== MODEL ||
      chunk.embedding.length !== DIMENSIONS ||
      !chunk.embedding.every(Number.isFinite)
    ) {
      throw new Error(`Invalid embedding for chunk ${chunk.id}`);
    }

    if (
      !Number.isSafeInteger(chunk.metadata.documentVersion) ||
      chunk.metadata.documentVersion < 0
    ) {
      throw new Error(`Invalid document version for chunk ${chunk.id}`);
    }

    const existing = documents.get(chunk.documentId);

    if (existing) {
      if (
        existing[0]!.metadata.documentVersion !== chunk.metadata.documentVersion
      ) {
        throw new Error(`Mixed document versions for ${chunk.documentId}`);
      }

      existing.push(chunk);
    } else {
      documents.set(chunk.documentId, [chunk]);
    }
  }

  return documents;
}

/**
 * Insert a new document or update an existing document only
 * when the incoming source version is newer.
 *
 * Returns false for stale or duplicate versions.
 */
async function persistDocument(
  chunk: EmbeddedChunk,
  db: pg.Client,
): Promise<boolean> {
  const result = await db.query(
    `INSERT INTO documents (
        id,
        entry_id,
        source,
        space_id,
        environment_id,
        content_type,
        locale,
        title,
        version,
        status,
        indexed_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())

      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        content_type = EXCLUDED.content_type,
        version = EXCLUDED.version,
        status = EXCLUDED.status,
        indexed_at = NOW()

      WHERE documents.version < EXCLUDED.version

      RETURNING id`,
    [
      chunk.documentId,
      chunk.entryId,
      chunk.metadata.source,
      chunk.metadata.spaceId,
      chunk.metadata.environmentId,
      chunk.metadata.contentType,
      chunk.metadata.locale,
      chunk.metadata.documentTitle,
      chunk.metadata.documentVersion,
      "published",
    ],
  );

  return result.rowCount === 1;
}

/**
 * Insert a validated chunk belonging to the accepted
 * document representation.
 */
async function persistChunk(
  chunk: EmbeddedChunk,
  db: pg.Client,
): Promise<void> {
  await db.query(
    `INSERT INTO chunks (
        id,
        document_id,
        chunk_index,
        text,
        headings,
        section,
        embedding,
        embedding_model,
        dimensions,
        indexed_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7::vector, $8, $9, NOW())`,
    [
      chunk.id,
      chunk.documentId,
      chunk.chunkIndex,
      chunk.text,
      chunk.metadata.headings ?? [],
      chunk.metadata.section || null,
      JSON.stringify(chunk.embedding),
      chunk.embeddingModel,
      chunk.embedding.length,
    ],
  );
}

/**
 * Remove the previous retrievable representation.
 * Must execute inside the document replacement transaction.
 */
async function deletePreviousVersions(
  documentId: string,
  db: pg.Client,
): Promise<void> {
  await db.query(
    `DELETE FROM chunks
     WHERE document_id = $1`,
    [documentId],
  );
}

export default persistInVectorDb;
