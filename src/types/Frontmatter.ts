import type { MaybePromise } from "./MaybePromise";

type FrontmatterFormat = "auto" | "yaml" | "toml";

type FrontmatterResult = {
  frontmatter: Record<string, unknown>;
  body: string;
};

type FrontmatterContext = {
  /** Path relative to `contentDir`, including the extension. */
  path: string;
  /** Lowercase extension including the leading dot. */
  extension: string;
  /** Path relative to `contentDir` without the extension. */
  slug: string;
};

type FrontmatterDelimiters =
  | string
  | {
      open: string;
      close?: string;
    };

type FrontmatterParser = (
  source: string,
  context: FrontmatterContext,
) => MaybePromise<FrontmatterResult | void>;

type FrontmatterDetector = (
  source: string,
  context: FrontmatterContext,
) => MaybePromise<boolean | void>;

type FrontmatterOptions = {
  /**
   * Parser to use for the block between delimiters. `auto` (the default)
   * tries YAML first and falls back to TOML for blocks that are not YAML
   * mappings.
   */
  format?: FrontmatterFormat;
  /** Delimiters around the frontmatter block. Defaults to `---`. */
  delimiters?: FrontmatterDelimiters;
  /** Replace the built-in splitter/parser for every content file. */
  parse?: FrontmatterParser;
  /**
   * Optional delimiter check. Return `false` to treat the whole source as the
   * body, or `true`/`undefined` to use the configured delimiters.
   */
  detect?: FrontmatterDetector;
};

export type {
  FrontmatterContext,
  FrontmatterDelimiters,
  FrontmatterDetector,
  FrontmatterFormat,
  FrontmatterOptions,
  FrontmatterParser,
  FrontmatterResult,
};
