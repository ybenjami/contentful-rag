import { embedQuery } from "./embedding/query-embedding.js";
import { vectorSearch } from "./retrieval/vector-search.js";

//const question = "What was Yaron's first car?";

const question = "מה הייתה המכונית הראשונה של ירון";

const embedding = await embedQuery(question);
const results = await vectorSearch(embedding);

console.table(
  results.map((row) => ({
    ...row,
    similarity: row.similarity.toFixed(4),
  })),
);
