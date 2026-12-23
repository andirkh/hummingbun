import type { Post } from "./Post";

type SortOrder = "asc" | "desc";

type SortKey = "date" | "title" | "weight" | "slug" | (string & {});

type SortSpec =
  | SortKey
  | { key: SortKey; order?: SortOrder }
  | { by: SortKey; order?: SortOrder }
  | ((a: Post, b: Post) => number);

type SortConfig = {
  posts?: SortSpec;
  pages?: SortSpec;
};

type SortEntries = {
  posts: Post[];
  pages: Post[];
  collections: Record<string, Post[]>;
};

export type { SortConfig, SortEntries, SortKey, SortOrder, SortSpec };
