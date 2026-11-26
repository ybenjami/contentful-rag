export type LocalizedField<T> = Record<string, T>;

export interface ContentfulLink<T extends string> {
  sys: {
    type: "Link";
    linkType: T;
    id: string;
  };
}

export interface ContentfulWebhook<
  TFields,
  TContentType extends string = string,
> {
  metadata: {
    tags: ContentfulLink<"Tag">[];
    concepts: ContentfulLink<"TaxonomyConcept">[];
  };
  fields: TFields;
  sys: {
    type: "Entry";
    id: string;
    space: ContentfulLink<"Space">;
    environment: ContentfulLink<"Environment">;
    contentType: ContentfulLink<"ContentType"> & {
      sys: {
        id: TContentType;
      };
    };
    createdBy: ContentfulLink<"User">;
    updatedBy: ContentfulLink<"User">;
    revision: number;
    createdAt: string;
    updatedAt: string;
    publishedVersion: number;
  };
}

export interface FAQFields {
  name: LocalizedField<string>;
  question: LocalizedField<string>;
  answer: LocalizedField<string>;
}

export interface BlogFields {
  name: LocalizedField<string>;
  blogArticle: LocalizedField<string>;
}

export type DeletedEntryWebhook = {
  sys: {
    type: "DeletedEntry";
    id: string;
    space: ContentfulLink<"Space">;
    environment: ContentfulLink<"Environment">;
    contentType: ContentfulLink<"ContentType">;
    revision: number;
    createdAt: string;
    updatedAt: string;
    deletedAt: string;
    deletedBy: ContentfulLink<"User">;
  };
};

export type FAQWebhook = ContentfulWebhook<FAQFields, "faq">;

export type BlogWebhook = ContentfulWebhook<BlogFields, "blog">;

export type KnowledgeWebhook = FAQWebhook | BlogWebhook;

export type KnowledgeLifecycleWebhook = KnowledgeWebhook | DeletedEntryWebhook;

export type Chunk = {
  id: string;
  documentId: string;
  entryId: string;
  text: string;
  chunkIndex: number;

  metadata: {
    source: string;
    spaceId: string;
    environmentId: string;
    contentType: string;
    locale: string;
    documentVersion: number;
    documentTitle: string;
    headings?: string[];
    section?: string;
  };
};

export type Section = {
  headings: string[];
  body: string;
};
export type EmbeddedChunk = Chunk & {
  embedding: number[];
  embeddingModel: string;
};
