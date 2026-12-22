import type { ComponentChildren } from "preact";
import type { SiteConfig, SiteConfigBase } from "./SiteConfig";

type PageProps<TSite extends SiteConfigBase = SiteConfig> = {
  title: string;
  description?: string;
  site: TSite;
  canonicalUrl?: string;
  imageUrl?: string;
  pageType?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  tags?: string[];
  noIndex?: boolean;
  hasTimerIsland?: boolean;
  children: ComponentChildren;
};

export type { PageProps };
