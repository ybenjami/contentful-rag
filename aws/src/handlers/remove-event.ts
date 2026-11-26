import { removeInVectorDb } from "../persistence/removeDocumentKnowledge.js";
import type { DeletedEntryWebhook } from "../types/types.js";

export async function removeEvent(payload: DeletedEntryWebhook): Promise<void> {
  const { sys } = payload;

  await removeInVectorDb({
    entryId: sys.id,
    spaceId: sys.space.sys.id,
    environmentId: sys.environment.sys.id,
    source: "contentful",
    revision: sys.revision,
  });
}
