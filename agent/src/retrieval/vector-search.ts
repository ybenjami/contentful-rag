import pg from "pg";
import { RetrievalResult } from "../types/types.js";

const MODEL = "text-embedding-3-small";

export async function vectorSearch(
  embedding: number[],
  topK: number = 5,
): Promise<RetrievalResult[]> {
  const { Client } = pg;
  const db = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await db.connect();

    const results = await db.query<RetrievalResult>(
      `SELECT
        id AS "chunkId",
        document_id AS "documentId",
        text,
        1 - (embedding <=> $1::vector) AS similarity
        FROM chunks
        WHERE embedding_model = $2
        ORDER BY embedding <=> $1::vector ASC
        LIMIT $3;`,
      [JSON.stringify(embedding), MODEL, topK],
    );

    return results.rows;
  } catch (error) {
    console.error("Error during vector search:", error);
    throw error;
  } finally {
    await db.end();
  }
}
