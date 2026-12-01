import type { EvaluationCategory, RagExecutionResult } from "../types/types.js";
import type { RetrievalMetrics } from "./evaluators/retrieval.js";
import type { GenerationMetrics } from "./evaluators/generation.js";

export interface EvaluationResult {
  caseId: string;
  category: EvaluationCategory;
  execution: RagExecutionResult;
  retrieval: RetrievalMetrics;
  generation: GenerationMetrics;
}
