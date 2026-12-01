export interface RetrievalResult {
  chunkId: string;
  documentId: string;
  text: string;
  similarity: number;
}
export interface EvaluationCase {
  id: string;
  question: string;
  locale: string;
  category: EvaluationCategory;

  expected: {
    answerable: boolean;
    answer?: string;
    relevantDocumentIds: string[];
    supportingDocumentIds: string[];
  };
}
export type EvaluationCategory =
  | "direct"
  | "paraphrase"
  | "unanswerable"
  | "out-of-domain"
  | "multilingual"
  | "prompt-injection"
  | "multi-hop";
export interface TokenUsage {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
}

export interface GenerationResult {
  answer: string;
  usage: TokenUsage;
}

export interface RagExecutionResult {
  strategy: "traditional" | "agentic";
  question: string;
  locale: string;
  answer: string;

  retrievedChunks: RetrievalResult[];

  metrics: {
    latencyMs: number;
    retrievalCalls: number;
    generationSteps: number;
    usage: TokenUsage;
  };
}
