import { chunkFAQText } from "../chunking/faqChunking.js";
import persistInVectorDb from "../persistence/addDocumentKnowledge.js";
import { isFAQWebhook, isBlogWebhook, isDeletedEntryWebhook } from "./guard.js";
import embedSingleVector from "../embedding/single-vector.js";
import type { KnowledgeWebhook, Chunk } from "../types/types.js";

export async function publishEvent(payload: KnowledgeWebhook) {
  let chunks: Chunk[] = [];
  if (isFAQWebhook(payload)) {
    chunks = chunkFAQText(payload);
  } else if (isBlogWebhook(payload)) {
    // chunks = await chunkBlogText(payload);
  }

  if (chunks.length === 0) {
    console.log("No chunks to embed and persist");
    return;
  }
  const embeddedChunks = await embedSingleVector(chunks);

  await persistInVectorDb(embeddedChunks);
  console.log(
    `Persisted ${embeddedChunks.length} embeddings Persisted Complete`,
  );
  return;
}
