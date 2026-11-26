import type {
  FAQWebhook,
  BlogWebhook,
  DeletedEntryWebhook,
  KnowledgeLifecycleWebhook,
} from "../types/types.js";

export function isFAQWebhook(
  payload: KnowledgeLifecycleWebhook,
): payload is FAQWebhook {
  return (
    payload.sys.type === "Entry" && payload.sys.contentType.sys.id === "faq"
  );
}

export function isBlogWebhook(
  payload: KnowledgeLifecycleWebhook,
): payload is BlogWebhook {
  return (
    payload.sys.type === "Entry" && payload.sys.contentType.sys.id === "blog"
  );
}

export function isDeletedEntryWebhook(
  payload: KnowledgeLifecycleWebhook,
): payload is DeletedEntryWebhook {
  return payload.sys.type === "DeletedEntry";
}
