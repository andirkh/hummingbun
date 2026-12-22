import type { SiteConfig, SiteConfigBase } from "./SiteConfig";

type NotFoundPageProps<TSite extends SiteConfigBase = SiteConfig> = {
  site: TSite;
};

export type { NotFoundPageProps };
