import OpenAI from "openai";
import type { Chunk, EmbeddedChunk } from "../types/types.js";

/**
 * Single-vector embedding strategy.
 *
 * Each input chunk is represented by exactly one dense vector.
 * Response cardinality must therefore match input cardinality.
 *
 * This is an application-specific invariant, not a universal
 * requirement of RAG architectures.
 *
 * This invariant is specific to single-vector representation
 * and does not apply to multi-vector embedding strategies.
 */

const openai = new OpenAI();
const MODEL = "text-embedding-3-small";
const DIMENSIONS = 1536;

const embedSingleVector = async (chunks: Chunk[]): Promise<EmbeddedChunk[]> => {
  console.log("Generating document embeddings...");

  const response = await openai.embeddings.create({
    model: MODEL,
    input: chunks.map((chunk) => chunk.text),
    encoding_format: "float",
    dimensions: DIMENSIONS,
  });

  // Match embeddings back to their input positions
  const embeddings = [...response.data].sort((a, b) => a.index - b.index);

  if (response.data.length !== chunks.length) {
    throw new Error("Embedding response count mismatch");
  }

  for (const [index, item] of embeddings.entries()) {
    if (item.index !== index) {
      throw new Error("Embedding index mismatch");
    }

    if (item.embedding.length !== DIMENSIONS) {
      throw new Error("Embedding dimension mismatch");
    }

    if (!item.embedding.every(Number.isFinite)) {
      throw new Error("Invalid embedding values");
    }
  }

  const embeddedChunks: EmbeddedChunk[] = chunks.map((chunk, index) => ({
    ...chunk,
    embedding: embeddings[index]!.embedding,
    embeddingModel: MODEL,
    dimensions: DIMENSIONS,
  }));

  if (embeddedChunks.length === 0) {
    throw new Error("No embedded chunks generated");
  }

  return embeddedChunks;
};
export default embedSingleVector;
