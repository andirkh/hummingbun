type UrlStyle = "flat" | "directory";

type OutputFilenames = {
  /** Generated stylesheet. Defaults to `styles.css`. */
  styles: string;
  /** Generated 404 page. Defaults to `404.html`. */
  notFound: string;
  /** Generated sitemap. Defaults to `sitemap.xml`. */
  sitemap: string;
  /** Generated robots file. Defaults to `robots.txt`. */
  robotsTxt: string;
};

type OutputFilenameKey = keyof OutputFilenames;

type BuildLogger = {
  log(message: string): void;
};

/**
 * Overrides for `Bun.build` when bundling island entrypoints. Entrypoints,
 * output directory, naming, root, and write mode are controlled by Hummingbun,
 * so they are intentionally omitted.
 */
type IslandBuildOptions = Partial<
  Omit<Bun.BuildConfig, "entrypoints" | "outdir" | "naming" | "root" | "write">
>;

/**
 * A bundled island artifact handed to `transformBundledIsland` before it is
 * written. Text artifacts such as JavaScript and source maps are decoded to
 * strings; binary assets stay as bytes.
 */
type BundledIsland = {
  /** Output path relative to `distributionDir`. */
  path: string;
  /** Artifact content. */
  content: string | Uint8Array;
  /** Source entrypoint that produced this artifact. */
  entrypoint: string;
  /** Bun artifact kind, e.g. `entry-point`, `chunk`, `sourcemap`, or `asset`. */
  kind?: string;
};

export type {
  BuildLogger,
  BundledIsland,
  IslandBuildOptions,
  OutputFilenameKey,
  OutputFilenames,
  UrlStyle,
};
