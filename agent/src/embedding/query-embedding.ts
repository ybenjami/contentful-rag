import OpenAI from "openai";

const openai = new OpenAI();

const MODEL = "text-embedding-3-small";
const DIMENSIONS = 1536;

export async function embedQuery(query: string): Promise<number[]> {
  if (!query.trim()) {
    throw new Error("Query cannot be empty");
  }

  console.log("Generating query embeddings...");

  const response = await openai.embeddings.create({
    model: MODEL,
    input: query,
    encoding_format: "float",
    dimensions: DIMENSIONS,
  });

  if (response.data.length !== 1) {
    throw new Error("Embedding response count mismatch");
  }

  const item = response.data[0];

  if (item.index !== 0) {
    throw new Error("Embedding index mismatch");
  }

  if (item.embedding.length !== DIMENSIONS) {
    throw new Error("Embedding dimension mismatch");
  }

  if (!item.embedding.every(Number.isFinite)) {
    throw new Error("Invalid embedding values");
  }

  return item.embedding;
}
export default embedQuery;
