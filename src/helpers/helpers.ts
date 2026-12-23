import type {
  OutputFilenameKey,
  OutputFilenames,
  Post,
  UrlStyle,
} from "../types";

const defaultOutputFilenames: OutputFilenames = {
  styles: "styles.css",
  notFound: "404.html",
  sitemap: "sitemap.xml",
  robotsTxt: "robots.txt",
};

function toArray(v: unknown): string[] {
  if (!v) return [];
  return Array.isArray(v) ? v : [v as string];
}

function toISODate(dateStr: unknown): string {
  if (!dateStr) return "";
  const d = new Date(dateStr as string);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0] as string;
}

function toBoolean(value: unknown): boolean {
  return value === true || value === "true";
}

function asset(path: string): string {
  return path.startsWith("/") || path.startsWith("http") ? path : `/${path}`;
}

function absoluteUrl(path = "/", url: string): string {
  if (path.startsWith("http")) return path;
  if (path === "/" || path === "") return `${url}/`;
  return `${url}/${path.replace(/^\/+/, "")}`;
}

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function excerpt(post: Post): string {
  const text = stripHtml(post.body);
  return `${text.slice(0, 150)}${text.length > 150 ? " ..." : ""}`;
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'\"]/g, character => {
    const entities: Record<string, string> = {
      "<": "&lt;",
      ">": "&gt;",
      "&": "&amp;",
      "'": "&apos;",
      '"': "&quot;",
    };
    return entities[character] as string;
  });
}

function joinPath(...parts: string[]) {
  return (
    "/" +
    parts
      .filter(Boolean)
      .map(part => encodeURIComponent(part))
      .join("/")
  );
}

/**
 * Output filename for an island entrypoint. The build writes the bundle to
 * `<distributionDir>/<filename>` and templates load it as `/<filename>`.
 */
function islandScriptFile(entrypoint: string): string {
  const basename = entrypoint.split(/[\\/]/).pop() ?? entrypoint;
  return `${basename.replace(/\.tsx?$/, "")}.js`;
}

/**
 * Resolve the output filename for a generated core asset, applying the
 * built-in defaults when `site.filenames` does not override it.
 */
function outputFileName(
  site: { filenames?: Partial<OutputFilenames> } | undefined,
  key: OutputFilenameKey,
): string {
  return site?.filenames?.[key] ?? defaultOutputFilenames[key];
}

type UrlStyleInput = UrlStyle | { urlStyle?: UrlStyle };

function resolveUrlStyle(input?: UrlStyleInput): UrlStyle {
  if (typeof input === "string") return input;
  return input?.urlStyle ?? "flat";
}

function trimSlashes(path: string): string {
  return path.replace(/^\/+|\/+$/g, "");
}

function encodePathSegments(path: string): string {
  return trimSlashes(path)
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
}

/**
 * Output path for a post, page, or collection entry, relative to
 * `distributionDir`. With `urlStyle: "flat"` this is `<slug>.html`; with
 * `"directory"` it is `<slug>/index.html`.
 */
function entryOutputPath(slug: string, style: UrlStyleInput = "flat"): string {
  const clean = trimSlashes(slug);
  return resolveUrlStyle(style) === "directory"
    ? `${clean}/index.html`
    : `${clean}.html`;
}

/**
 * Site-relative URL for a post, page, or collection entry. Matches
 * `entryOutputPath`, so templates and sitemaps follow `site.urlStyle`.
 */
function entryUrl(slug: string, style: UrlStyleInput = "flat"): string {
  const encoded = encodePathSegments(slug);
  return resolveUrlStyle(style) === "directory"
    ? `/${encoded}/`
    : `/${encoded}.html`;
}

/**
 * Site-relative URL for a paginated listing at `basePath`. An empty basePath
 * resolves to the site root.
 */
function listingUrl(basePath = ""): string {
  const encoded = encodePathSegments(basePath);
  return encoded ? `/${encoded}/` : "/";
}

export {
  toArray,
  toISODate,
  toBoolean,
  asset,
  absoluteUrl,
  stripHtml,
  excerpt,
  escapeXml,
  joinPath,
  islandScriptFile,
  defaultOutputFilenames,
  outputFileName,
  entryOutputPath,
  entryUrl,
  listingUrl,
};
