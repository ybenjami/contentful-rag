import { tool } from "ai";
import { z } from "zod";
import { embedQuery } from "../embedding/query-embedding.js";
import { vectorSearch } from "../retrieval/vector-search.js";

export const searchKnowledge = tool({
  description: `
        Search the knowledge base for information
        relevant to the user's question.
    `,

  inputSchema: z.object({
    query: z.string().trim().min(1).describe("The semantic search query"),
  }),

  execute: async ({ query }) => {
    console.log("Knowledge search:", query);

    const embedding = await embedQuery(query);
    const results = await vectorSearch(embedding);

    return results;
  },
});
