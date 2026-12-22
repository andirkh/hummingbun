import type { ComponentType } from "preact";
import type { NotFoundPageProps } from "./NotFoundPageProps";
import type { PostListProps } from "./PostListProps";
import type { PostPageProps } from "./PostPageProps";
import type { SiteConfig, SiteConfigBase } from "./SiteConfig";
import type { TaxonomyIndexProps } from "./TaxonomyIndexProps";

type TemplateConfig<TSite extends SiteConfigBase = SiteConfig> = {
  PostTemplate: ComponentType<PostPageProps<TSite>>;
  PostListTemplate: ComponentType<PostListProps<TSite>>;
  TaxonomyTemplate: ComponentType<TaxonomyIndexProps<TSite>>;
  NotFoundTemplate: ComponentType<NotFoundPageProps<TSite>>;
};

export type { TemplateConfig };
