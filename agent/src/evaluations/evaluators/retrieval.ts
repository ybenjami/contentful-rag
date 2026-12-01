export interface RetrievalMetrics {
  precision: number | null;
  recall: number | null;
  f1: number | null;
}

export function evaluateRetrieval(
  retrievedDocumentIds: string[],
  relevantDocumentIds: string[],
): RetrievalMetrics {
  const retrieved = new Set(retrievedDocumentIds);
  const relevant = new Set(relevantDocumentIds);

  const truePositives = [...retrieved].filter((id) => relevant.has(id)).length;

  const precision = retrieved.size > 0 ? truePositives / retrieved.size : null;

  const recall = relevant.size > 0 ? truePositives / relevant.size : null;

  const denominator = retrieved.size + relevant.size;

  const f1 = denominator > 0 ? (2 * truePositives) / denominator : null;

  return { precision, recall, f1 };
}
