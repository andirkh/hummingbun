import { TOML, YAML } from "bun";

import type {
  FrontmatterDelimiters,
  FrontmatterFormat,
  FrontmatterOptions,
  FrontmatterResult,
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function resolveDelimiters(delimiters?: FrontmatterDelimiters): {
  open: string;
  close: string;
} {
  if (!delimiters) return { open: "---", close: "---" };
  if (typeof delimiters === "string") {
    if (!delimiters) {
      throw new Error("[hummingbun] frontmatter delimiter must not be empty");
    }
    return { open: delimiters, close: delimiters };
  }
  if (typeof delimiters.open !== "string" || !delimiters.open) {
    throw new Error("[hummingbun] frontmatter open delimiter must not be empty");
  }
  const close = delimiters.close ?? delimiters.open;
  if (typeof close !== "string" || !close) {
    throw new Error(
      "[hummingbun] frontmatter close delimiter must not be empty",
    );
  }
  return {
    open: delimiters.open,
    close,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Split a source file into its frontmatter block and body. Returns `null`
 * when the configured delimiters are not present at the start of the file.
 */
function splitFrontmatter(
  source: string,
  delimiters?: FrontmatterDelimiters,
): { block: string; body: string } | null {
  const { open, close } = resolveDelimiters(delimiters);
  const pattern = new RegExp(
    `^${escapeRegExp(open)}\\r?\\n(?:([\\s\\S]*?)\\r?\\n)?${escapeRegExp(close)}(?:\\r?\\n|$)([\\s\\S]*)$`,
  );
  const match = source.match(pattern);
  if (!match) return null;
  return { block: match[1] ?? "", body: match[2] ?? "" };
}

function looksLikeToml(block: string): boolean {
  for (const line of block.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (/^\[[^\]]+\]$/.test(trimmed)) return true;
    if (/^(?:[A-Za-z0-9_-]+|"[^"]+"|'[^']+')\s*=/.test(trimmed)) {
      return true;
    }
  }
  return false;
}

function looksLikeYaml(block: string): boolean {
  return /^(?:[\w"'][\w ."'-]*)\s*:/m.test(block);
}

function ensureRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

/**
 * Parse a frontmatter block using YAML or TOML. With `format: "auto"` the
 * block is parsed as YAML first; TOML is only tried when YAML does not produce
 * a mapping. This keeps YAML values containing `=`, such as URLs with query
 * strings, from being misclassified as TOML.
 */
function parseFrontmatterBlock(
  block: string,
  format: FrontmatterFormat = "auto",
): Record<string, unknown> {
  if (!block.trim()) return {};

  if (format === "yaml") return ensureRecord(YAML.parse(block));
  if (format === "toml") return ensureRecord(TOML.parse(block));

  let yamlError: unknown;
  try {
    const yamlValue = YAML.parse(block);
    if (isRecord(yamlValue)) return yamlValue;
  } catch (error) {
    yamlError = error;
  }

  if (looksLikeToml(block)) {
    try {
      return ensureRecord(TOML.parse(block));
    } catch (tomlError) {
      if (yamlError && !looksLikeYaml(block)) throw tomlError;
      if (yamlError) throw yamlError;
      throw tomlError;
    }
  }

  if (yamlError) throw yamlError;
  return {};
}

/**
 * Parse a content file into frontmatter and a body. Delimiters default to
 * `---`; `options.format` controls YAML/TOML/auto parsing. The `parse` and
 * `detect` callbacks are build-time options handled by `hummingbunBuild`;
 * this helper performs the built-in split and parse.
 */
function parseFrontmatter(
  source: string,
  options: FrontmatterOptions = {},
): FrontmatterResult {
  const parts = splitFrontmatter(source, options.delimiters);
  if (!parts) return { frontmatter: {}, body: source };
  return {
    frontmatter: parseFrontmatterBlock(parts.block, options.format),
    body: parts.body,
  };
}

export {
  parseFrontmatter,
  parseFrontmatterBlock,
  splitFrontmatter,
};
