import { readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { renderToString } from 'katex';
import type { HummingbunPlugin } from 'hummingbun';

const katexDistDir = join(
  dirname(Bun.resolveSync('katex/package.json', import.meta.dir)),
  'dist',
);

function renderMath(tex: string, displayMode: boolean): string | null {
  try {
    return renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    return null;
  }
}

/**
 * Renders `$...$` (inline) and `$$...$$` (display) math with KaTeX.
 *
 * Source math is replaced with plain placeholders before Markdown or MDX sees
 * it, which keeps TeX braces away from MDX expressions and stops Markdown from
 * interpreting TeX punctuation. The placeholders are restored to KaTeX HTML in
 * `transformBody`. The plugin also appends KaTeX's stylesheet in `styles` and
 * emits its WOFF2 fonts through `ctx.emitFile` in `buildEnd`.
 */
export function mathPlugin(): HummingbunPlugin {
  let nextId = 0;
  const rendered = new Map<string, string>();

  const renderText = (text: string): string =>
    text.replace(
      /\$\$([\s\S]+?)\$\$|\$([^\s$][^$\n]*?)\$/g,
      (
        whole: string,
        display: string | undefined,
        inline: string | undefined,
      ) => {
        const tex = display ?? inline;
        if (!tex) return whole;
        const html = renderMath(tex, display !== undefined);
        if (!html) return whole;

        nextId += 1;
        const token = `HUMMINGBUNMATH${nextId}END`;
        rendered.set(token, html);
        return token;
      },
    );

  return {
    name: 'example:math',
    buildStart() {
      nextId = 0;
      rendered.clear();
    },
    transformMarkdown(markdown) {
      // Leave fenced and inline code untouched so `$` inside code samples is
      // not treated as math.
      const codePattern = /```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`/g;
      let result = '';
      let lastIndex = 0;

      for (const match of markdown.matchAll(codePattern)) {
        const index = match.index ?? 0;
        result += renderText(markdown.slice(lastIndex, index));
        result += match[0];
        lastIndex = index + match[0].length;
      }

      result += renderText(markdown.slice(lastIndex));
      return result;
    },
    transformBody(html) {
      return html.replace(/HUMMINGBUNMATH(\d+)END/g, (token) => {
        const math = rendered.get(token);
        if (!math) return token;
        rendered.delete(token);
        return math;
      });
    },
    async styles(css) {
      const katexCss = await readFile(
        join(katexDistDir, 'katex.min.css'),
        'utf8',
      );
      return `${css}\n${katexCss}`;
    },
    async buildEnd(ctx) {
      const fontsDir = join(katexDistDir, 'fonts');
      const fonts = (await readdir(fontsDir)).filter((font) =>
        font.endsWith('.woff2'),
      );
      await Promise.all(
        fonts.map(async (font) => {
          const content = new Uint8Array(
            await readFile(join(fontsDir, font)),
          );
          await ctx.emitFile(`fonts/${font}`, content);
        }),
      );
    },
  };
}
