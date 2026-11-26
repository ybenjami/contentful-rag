import type { Chunk, FAQWebhook } from "../types/types.js";
/**
 *
 * Embedding the question and answer together is the most sensible starting strategy for the current FAQ content model.
 * However,lets explicitly articulate why and recognize the trade-offs.
 *
 * Option 1:
 *      Strategy: Question only
 *      Strength: Matches paraphrased user questions well
 *      Weakness: May miss queries containing facts found only in the answer
 *
 * Option 2:
 *      Strategy: Answer only
 *      Strength: Captures factual information and entities
 *      Weakness: May lose the original intent of the FAQ
 
 *
 * Option 3:
 *      Strategy: Question + answer
 *      Strength: Captures both intent and factual information
 *      Weakness: Longer answers may dilute the relevance of the question
 *
 */

export const chunkFAQText = (contentObject: FAQWebhook): Chunk[] => {
  const chunks: Chunk[] = [];
  for (const locale in contentObject.fields?.question) {
    const question = contentObject.fields?.question[locale];
    const answer = contentObject.fields?.answer[locale];

    const spaceId = contentObject.sys.space.sys.id;
    const environmentId = contentObject.sys.environment.sys.id;
    const entryId = contentObject.sys.id;

    const documentId = `contentful:${spaceId}:${environmentId}:${entryId}:${locale}`;
    const chunkId = `${documentId}:0`;

    if (!question?.trim() || !answer?.trim()) {
      throw new Error(`Incomplete FAQ content for locale: ${locale}`);
    }

    const contentAsChunk = `Question: ${question}\nAnswer: ${answer}`;
    const chunk: Chunk = {
      id: chunkId,
      text: contentAsChunk,
      documentId: documentId,
      entryId: entryId,
      chunkIndex: 0,
      metadata: {
        source: `contentful`,
        documentTitle: contentObject.fields?.name[locale] || "",
        headings: [],
        section: "",
        spaceId: contentObject.sys.space.sys.id,
        environmentId: contentObject.sys.environment.sys.id,
        contentType: contentObject.sys.contentType.sys.id,
        locale: locale,
        documentVersion: contentObject.sys.revision,
      },
    };

    chunks.push(chunk);
  }
  return chunks;
};
