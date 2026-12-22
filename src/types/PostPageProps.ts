import type { Post } from "./Post";
import type { SiteConfig, SiteConfigBase } from "./SiteConfig";

type PostPageProps<TSite extends SiteConfigBase = SiteConfig> = {
  site: TSite;
  post: Post;
  previous?: Post;
  next?: Post;
};

export type { PostPageProps };
