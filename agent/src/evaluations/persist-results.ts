import { mkdir, writeFile } from "node:fs/promises";
import type { EvaluationResult } from "./types.js";

export async function persistResults(
  results: EvaluationResult[],
): Promise<string> {
  const directory = "evaluation-results";

  await mkdir(directory, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");

  const filePath = `${directory}/evaluation-${timestamp}.json`;

  const report = {
    executedAt: new Date().toISOString(),
    totalExecutions: results.length,
    generationModel: "gpt-4.1-mini",
    embeddingModel: "text-embedding-3-small",
    judgeModel: "gpt-4.1",
    results,
  };

  await writeFile(filePath, JSON.stringify(report, null, 2), "utf-8");

  return filePath;
}
