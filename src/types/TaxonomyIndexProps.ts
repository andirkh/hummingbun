import type { SiteConfig, SiteConfigBase } from "./SiteConfig";

type TaxonomyIndexProps<TSite extends SiteConfigBase = SiteConfig> = {
  site: TSite;
  label: string;
  names: string[];
};

export type { TaxonomyIndexProps };
