import type { SiteConfig, SiteConfigBase } from "./SiteConfig";

type TaxonomyIndexProps<TSite extends SiteConfigBase = SiteConfig> = {
  site: TSite;
  label: string;
  names: string[];
  /** Human-readable taxonomy title when configured. */
  title?: string;
};

export type { TaxonomyIndexProps };
