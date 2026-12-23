import type { CompileOptions } from "@mdx-js/mdx";
import type { MaybePromise } from "./MaybePromise";

type ContentRenderContext = {
  /** Path relative to `contentDir`, including the extension. */
  path: string;
  /** Lowercase extension including the leading dot. */
  extension: string;
  /** Path relative to `contentDir` without the extension. */
  slug: string;
  /** Absolute path of the content file. */
  absolutePath: string;
  /** Parsed frontmatter for the file. */
  frontmatter: Record<string, unknown>;
};

type ContentRenderer = (
  source: string,
  context: ContentRenderContext,
) => MaybePromise<string>;

type MarkdownOptions = {
  /** Replace `Bun.markdown.html` with a custom Markdown renderer. */
  render?: ContentRenderer;
};

type MdxOptions = {
  /** Remark plugins passed to `@mdx-js/mdx` evaluate. */
  remarkPlugins?: CompileOptions["remarkPlugins"];
  /** Rehype plugins passed to `@mdx-js/mdx` evaluate. */
  rehypePlugins?: CompileOptions["rehypePlugins"];
  /** Replace the built-in MDX evaluator with a custom renderer. */
  render?: ContentRenderer;
};

export type {
  ContentRenderContext,
  ContentRenderer,
  MarkdownOptions,
  MdxOptions,
};
