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
  isPage: boolean;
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
