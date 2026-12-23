import { defaultOutputFilenames } from "./helpers/helpers";
import { assertSafeRelativePath } from "./paths";
import type {
  CollectionDefinition,
  CollectionListingConfig,
  CollectionsConfig,
  OutputFilenameKey,
  SiteConfigBase,
  TaxonomiesConfig,
  TaxonomyConfigValue,
  TaxonomyDefinition,
} from "./types";

const defaultContentExtensions = [".md", ".mdx"];

function normalizeContentExtensions(extensions?: string[]): string[] {
  const source =
    extensions && extensions.length > 0 ? extensions : defaultContentExtensions;
  return [
    ...new Set(
      source
        .filter((extension) => typeof extension === "string")
        .map((extension) => {
          const trimmed = extension.trim().toLowerCase();
          return trimmed.startsWith(".") ? trimmed : `.${trimmed}`;
        })
        .filter((extension) => extension.length > 1),
    ),
  ];
}

function normalizeBasePath(value: string | undefined, label: string): string {
  if (value === undefined) return "";
  if (typeof value !== "string") {
    throw new Error(`[hummingbun] ${label} must be a string`);
  }
  const trimmed = value.replace(/^\/+|\/+$/g, "");
  if (!trimmed) return "";
  assertSafeRelativePath(trimmed, label);
  return trimmed;
}

/**
 * Fill build-time defaults on the build-local site copy. Safe to call before
 * and after plugin `config` hooks; nested defaults are recreated each time so
 * the caller's config is never mutated.
 */
function applySiteDefaults<TSite extends SiteConfigBase>(site: TSite): TSite {
  site.useKinu = site.useKinu ?? true;
  site.contentExtensions = normalizeContentExtensions(site.contentExtensions);
  site.includeDrafts = site.includeDrafts ?? false;
  site.generateSitemap = site.generateSitemap ?? true;
  site.generateRobotsTxt = site.generateRobotsTxt ?? true;
  site.generate404 = site.generate404 ?? true;
  site.copyStatic = site.copyStatic ?? true;
  site.mergePageMenu = site.mergePageMenu ?? true;
  site.quiet = site.quiet ?? false;
  site.readingTimeWpm = site.readingTimeWpm ?? 200;
  if (!Number.isFinite(site.readingTimeWpm) || site.readingTimeWpm <= 0) {
    throw new Error("[hummingbun] site.readingTimeWpm must be greater than 0");
  }

  site.urlStyle = site.urlStyle ?? "flat";
  if (site.urlStyle !== "flat" && site.urlStyle !== "directory") {
    throw new Error(
      '[hummingbun] site.urlStyle must be either "flat" or "directory"',
    );
  }

  const filenames = {
    ...defaultOutputFilenames,
    ...(site.filenames ?? {}),
  };
  for (const key of Object.keys(defaultOutputFilenames) as OutputFilenameKey[]) {
    let filename = filenames[key];
    if (typeof filename !== "string") {
      throw new Error(`[hummingbun] site.filenames.${key} must be a string`);
    }
    filename = filename.replace(/^\/+/, "");
    if (!filename || filename.endsWith("/") || filename.endsWith("\\")) {
      throw new Error(
        `[hummingbun] site.filenames.${key} must be a relative file path`,
      );
    }
    assertSafeRelativePath(filename, `site.filenames.${key}`);
    filenames[key] = filename;
  }
  site.filenames = filenames;

  const islandBuild = site.islandBuild ?? {};
  site.islandBuild = {
    ...islandBuild,
    target: islandBuild.target ?? "browser",
    minify: islandBuild.minify ?? true,
  };
  site.extraOutputDirs = Array.isArray(site.extraOutputDirs)
    ? [...site.extraOutputDirs]
    : [];
  return site;
}

function normalizeTaxonomyDefinition(
  definition: TaxonomyDefinition,
): TaxonomyDefinition | null {
  if (!definition || typeof definition.name !== "string") return null;
  const name = definition.name.trim();
  if (!name) return null;
  assertSafeRelativePath(name, "taxonomy name");
  return {
    name,
    key:
      typeof definition.key === "string" && definition.key.trim()
        ? definition.key.trim()
        : name,
    title:
      typeof definition.title === "string" && definition.title
        ? definition.title
        : name,
    enabled:
      typeof definition.enabled === "boolean" ? definition.enabled : true,
  };
}

function mergeTaxonomyValue(
  base: TaxonomyDefinition | undefined,
  name: string,
  value: TaxonomyConfigValue,
): TaxonomyDefinition {
  if (typeof value === "boolean") {
    return { ...(base ?? { name }), name, enabled: value };
  }
  return { ...(base ?? { name }), ...value, name };
}

/**
 * Resolve taxonomy settings into a normalized array. An array is a complete
 * list; a map is merged over the built-in `categories` and `tags`.
 */
function resolveTaxonomies(input?: TaxonomiesConfig): TaxonomyDefinition[] {
  let definitions: TaxonomyDefinition[];
  if (!input) {
    definitions = [{ name: "categories" }, { name: "tags" }];
  } else if (Array.isArray(input)) {
    definitions = input;
  } else {
    const map = new Map<string, TaxonomyDefinition>([
      ["categories", { name: "categories" }],
      ["tags", { name: "tags" }],
    ]);
    for (const [name, value] of Object.entries(input)) {
      if (value === undefined) continue;
      map.set(name, mergeTaxonomyValue(map.get(name), name, value));
    }
    definitions = [...map.values()];
  }

  const resolved = new Map<string, TaxonomyDefinition>();
  for (const definition of definitions) {
    const normalized = normalizeTaxonomyDefinition(definition);
    if (!normalized) continue;
    const existing = resolved.get(normalized.name);
    resolved.set(
      normalized.name,
      existing
        ? {
            ...existing,
            ...normalized,
            title:
              normalized.title === normalized.name && existing.title
                ? existing.title
                : normalized.title,
          }
        : normalized,
    );
  }
  return [...resolved.values()];
}

function normalizeCollectionDefinition(
  definition: CollectionDefinition,
): CollectionDefinition | null {
  if (!definition || typeof definition.name !== "string") return null;
  const name = definition.name.trim();
  if (!name) return null;
  assertSafeRelativePath(name, "collection name");
  const title =
    typeof definition.title === "string" && definition.title
      ? definition.title
      : name;

  let listing: boolean | CollectionListingConfig = definition.listing ?? true;
  if (listing !== false) {
    const raw = listing === true ? {} : listing;
    const basePath = normalizeBasePath(
      raw.basePath ?? name,
      `collection "${name}" listing basePath`,
    );
    if (
      raw.pageSize !== undefined &&
      (!Number.isFinite(raw.pageSize) || raw.pageSize < 1)
    ) {
      throw new Error(
        `[hummingbun] collection "${name}" listing.pageSize must be at least 1`,
      );
    }
    listing = {
      basePath,
      title:
        typeof raw.title === "string" && raw.title ? raw.title : title,
      ...(raw.pageSize !== undefined ? { pageSize: raw.pageSize } : {}),
    };
  }

  return {
    name,
    title,
    listing,
    sort: definition.sort,
    previousNext: definition.previousNext ?? true,
    sitemap: definition.sitemap ?? true,
  };
}

/**
 * Resolve collection settings into a normalized array. `false` entries in the
 * map form are ignored; array entries are the complete list.
 */
function resolveCollections(input?: CollectionsConfig): CollectionDefinition[] {
  if (!input) return [];

  let definitions: CollectionDefinition[];
  if (Array.isArray(input)) {
    definitions = input;
  } else {
    definitions = [];
    for (const [name, value] of Object.entries(input)) {
      if (value === undefined || value === false) continue;
      definitions.push(
        typeof value === "boolean" ? { name } : { name, ...value },
      );
    }
  }

  const resolved = new Map<string, CollectionDefinition>();
  for (const definition of definitions) {
    const normalized = normalizeCollectionDefinition(definition);
    if (!normalized) continue;
    const existing = resolved.get(normalized.name);
    resolved.set(
      normalized.name,
      existing ? { ...existing, ...normalized } : normalized,
    );
  }
  return [...resolved.values()];
}

type ResolvedPostsIndex = {
  enabled: boolean;
  basePath: string;
  title: string;
  pageSize: number;
};

function resolvePostsIndex(site: SiteConfigBase): ResolvedPostsIndex {
  const raw = site.postsIndex;
  if (raw === false) {
    return {
      enabled: false,
      basePath: "",
      title: "Posts",
      pageSize: site.pageSize,
    };
  }
  const config = raw === true || raw === undefined ? {} : raw;
  const basePath = normalizeBasePath(config.basePath, "postsIndex basePath");
  const pageSize = config.pageSize ?? site.pageSize;
  if (!Number.isFinite(pageSize) || pageSize < 1) {
    throw new Error("[hummingbun] postsIndex.pageSize must be at least 1");
  }
  return {
    enabled: true,
    basePath,
    title:
      typeof config.title === "string" && config.title ? config.title : "Posts",
    pageSize,
  };
}

export {
  applySiteDefaults,
  normalizeContentExtensions,
  resolveCollections,
  resolvePostsIndex,
  resolveTaxonomies,
};
export type { ResolvedPostsIndex };
