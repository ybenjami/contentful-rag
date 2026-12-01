import { embedQuery } from "../embedding/query-embedding.js";
import { vectorSearch } from "../retrieval/vector-search.js";
import { generateAnswer } from "../generation/generate-answer.js";
import type { RagExecutionResult } from "../types/types.js";

export async function traditionalRag(
  question: string,
  locale: string = "en-US",
): Promise<RagExecutionResult> {
  const start = performance.now();

  const embedding = await embedQuery(question);
  const results = await vectorSearch(embedding);

  const generation = await generateAnswer(question, results, locale);

  return {
    strategy: "traditional",
    question,
    locale,
    answer: generation.answer,
    retrievedChunks: results,

    metrics: {
      latencyMs: performance.now() - start,
      retrievalCalls: 1,
      generationSteps: results.length > 0 ? 1 : 0,
      usage: generation.usage,
    },
  };
}
