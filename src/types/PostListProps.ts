import type { Post } from "./Post";
import type { SiteConfig, SiteConfigBase } from "./SiteConfig";

type PostListProps<TSite extends SiteConfigBase = SiteConfig> = {
  site: TSite;
  title: string;
  posts: Post[];
  page: number;
  totalPages: number;
  basePath: string;
  canonicalUrl: string;
};

export type { PostListProps };
