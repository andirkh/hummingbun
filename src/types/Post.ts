type PostBase = {
  title: string;
  date: string;
  slug: string;
  body: string;
  description: string;
  image: string;
  authorAvatar: string;
  categories: string[];
  tags: string[];
  readingTime: number;
  /** Whether the source frontmatter marked this entry as a draft. */
  draft: boolean;
  isPage: boolean;
  /** Optional `collection` frontmatter value. */
  collection?: string;
  /** Optional `template` frontmatter value, used for entry template lookup. */
  templateName?: string;
  /** Optional `weight` frontmatter value, used by sorting and menus. */
  weight?: number;
  island?: string;
  menuName?: string;
  menuWeight?: number;

  /**
   * The full frontmatter object, including custom fields. Custom fields are
   * also copied onto the post as top-level properties.
   */
  frontmatter: Record<string, unknown>;
};

type Post = PostBase & Record<string, unknown>;

export type { Post };
