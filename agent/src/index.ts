import { persistResults } from "./evaluations/persist-results.js";
import { runEvaluation } from "./evaluations/run-evaluation.js";

import { traditionalRag } from "./rag/traditional-rag.js";
import { agenticRag } from "./rag/agentic-rag.js";

const question = "What was Yaron's first car?";

const traditional = await traditionalRag(question, "en-US");
const agentic = await agenticRag(question, "en-US");

console.dir(traditional, { depth: null });
console.dir(agentic, { depth: null });

const results = await runEvaluation();

// Persist the evaluation results to a file
const reportPath = await persistResults(results);

console.log(`Evaluation report saved to: ${reportPath}`);

for (const result of results) {
  const metrics = result.generation;

  if (
    !metrics.correctness ||
    !metrics.faithfulness ||
    !metrics.abstentionAccuracy ||
    !metrics.localeAdherence
  ) {
    console.log({
      caseId: result.caseId,
      strategy: result.execution.strategy,
      answer: result.execution.answer,
      reasoning: metrics.reasoning,
    });
  }
}

console.table(
  results.map((result) => ({
    caseId: result.caseId,
    strategy: result.execution.strategy,

    precision: result.retrieval.precision,
    recall: result.retrieval.recall,
    f1: result.retrieval.f1,

    correctness: result.generation.correctness,
    faithfulness: result.generation.faithfulness,
    abstention: result.generation.abstentionAccuracy,
    locale: result.generation.localeAdherence,

    latencyMs: Math.round(result.execution.metrics.latencyMs),
    retrievalCalls: result.execution.metrics.retrievalCalls,
    generationSteps: result.execution.metrics.generationSteps,
    tokens: result.execution.metrics.usage.totalTokens,
  })),
);
