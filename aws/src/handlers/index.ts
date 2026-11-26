import type { SQSHandler } from "aws-lambda";
import type { KnowledgeLifecycleWebhook } from "../types/types.js";
import { isDeletedEntryWebhook } from "./guard.js";
import { publishEvent } from "./publish-event.js";
import { removeEvent } from "./remove-event.js";

export const handler: SQSHandler = async (event, context) => {
  for (const record of event.Records) {
    const messageBody = record.body;

    //Structured content is not just a delivery mechanism for digital experiences.
    //  It can also provide natural semantic boundaries for AI retrieval systems,
    //  reducing the need for arbitrary text segmentation.

    const payload: KnowledgeLifecycleWebhook = JSON.parse(messageBody);

    if (isDeletedEntryWebhook(payload)) {
      await removeEvent(payload);
      //run delete
    } else {
      await publishEvent(payload);
    }
  }
  return;
};
//
