import type { ComponentType } from "preact";
import type { NotFoundPageProps } from "./NotFoundPageProps";
import type { PostListProps } from "./PostListProps";
import type { PostPageProps } from "./PostPageProps";
import type { SiteConfig, SiteConfigBase } from "./SiteConfig";
import type { TaxonomyIndexProps } from "./TaxonomyIndexProps";

type TemplateConfig<TSite extends SiteConfigBase = SiteConfig> = {
  PostTemplate: ComponentType<PostPageProps<TSite>>;
  /** Used for standalone pages when provided; falls back to `PostTemplate`. */
  PageTemplate?: ComponentType<PostPageProps<TSite>>;
  PostListTemplate: ComponentType<PostListProps<TSite>>;
  TaxonomyTemplate: ComponentType<TaxonomyIndexProps<TSite>>;
  /** Optional: 404 generation is skipped when this is omitted. */
  NotFoundTemplate?: ComponentType<NotFoundPageProps<TSite>>;
  /**
   * Named entry templates selectable with `template: <name>` frontmatter.
   * `resolveTemplate` plugin hooks can also choose a template per entry.
   */
  entryTemplates?: Record<string, ComponentType<PostPageProps<TSite>>>;
};

export type { TemplateConfig };
