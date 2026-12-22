import { stripHtml } from 'hummingbun';
import type { HummingbunPlugin, Post } from 'hummingbun';

export type TocEntry = {
  id: string;
  text: string;
  depth: number;
};

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim()
      .replace(/\s+/g, '-') || 'section'
  );
}

/**
 * Adds heading ids and a table of contents for content that opts in with
 * `toc: true` frontmatter. The result is stored on `post.toc`, which the
 * example PostPage reads.
 */
export function tocPlugin(): HummingbunPlugin {
  return {
    name: 'example:toc',
    transformPost(post) {
      if (post.frontmatter.toc !== true) return;

      const toc: TocEntry[] = [];
      const seen = new Map<string, number>();

      post.body = post.body.replace(
        /<h([2-4])([^>]*)>([\s\S]*?)<\/h\1>/g,
        (match, depth: string, attrs: string, inner: string) => {
          const text = stripHtml(inner);
          if (!text) return match;

          const base = slugify(text);
          const count = seen.get(base) ?? 0;
          seen.set(base, count + 1);
          const id = count === 0 ? base : `${base}-${count + 1}`;
          const cleanAttrs = attrs.replace(/\sid="[^"]*"/, '');

          toc.push({ id, text, depth: Number(depth) });
          return `<h${depth}${cleanAttrs} id="${id}">${inner}</h${depth}>`;
        },
      );

      if (toc.length > 0) {
        (post as Post & { toc?: TocEntry[] }).toc = toc;
      }
    },
  };
}
