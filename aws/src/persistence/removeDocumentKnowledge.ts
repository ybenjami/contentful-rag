import pg from "pg";

const { Client } = pg;

type RemoveKnowledgeInput = {
  entryId: string;
  spaceId: string;
  environmentId: string;
  source: string;
  revision: number;
};

export async function removeInVectorDb(
  input: RemoveKnowledgeInput,
): Promise<void> {
  const db = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await db.connect();

    const result = await db.query(
      `DELETE FROM documents
             WHERE source = $1
               AND space_id = $2
               AND environment_id = $3
               AND entry_id = $4
               AND version <= $5`,
      [
        input.source,
        input.spaceId,
        input.environmentId,
        input.entryId,
        input.revision,
      ],
    );

    console.log("Knowledge removal complete", {
      entryId: input.entryId,
      revision: input.revision,
      removedDocuments: result.rowCount,
    });
  } finally {
    await db.end();
  }
}
