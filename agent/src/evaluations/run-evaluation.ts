import goldenDataset from "./datasets/golden-dataset.js";
import { traditionalRag } from "../rag/traditional-rag.js";
import { agenticRag } from "../rag/agentic-rag.js";
import { evaluateRetrieval } from "./evaluators/retrieval.js";
import type { EvaluationResult } from "./types.js";
import { evaluateGeneration } from "./evaluators/generation.js";

export async function runEvaluation(): Promise<EvaluationResult[]> {
  const results: EvaluationResult[] = [];

  const strategies = [traditionalRag, agenticRag];

  for (const testCase of goldenDataset) {
    for (const strategy of strategies) {
      const execution = await strategy(testCase.question, testCase.locale);

      const retrievedDocumentIds = execution.retrievedChunks.map(
        (chunk) => chunk.documentId,
      );

      const retrieval = evaluateRetrieval(
        retrievedDocumentIds,
        testCase.expected.relevantDocumentIds,
      );

      const generation = await evaluateGeneration(testCase, execution);

      results.push({
        caseId: testCase.id,
        category: testCase.category,
        execution,
        retrieval,
        generation,
      });
    }
  }

  return results;
}
