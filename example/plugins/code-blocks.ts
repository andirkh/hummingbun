import { definePlugin, type HummingbunPlugin } from 'hummingbun';

const preCodePattern =
  /<pre><code(?: class="language-([^"]+)")?>([\s\S]*?)<\/code><\/pre>/g;

/**
 * Wraps every fenced code block in a labelled figure. The markup is produced
 * at build time; `static/main.css` styles the label and frame.
 */
export function codeBlocksPlugin(): HummingbunPlugin {
  return definePlugin({
    name: 'example:code-blocks',
    transformBody(html) {
      return html.replace(
        preCodePattern,
        (_match, language: string | undefined, code: string) => {
          const languageName = language || 'text';
          const codeClass = ` class="language-${languageName}"`;
          return (
            `<figure class="code-block" data-language="${languageName}">` +
            `<figcaption class="code-block-label">${languageName.toUpperCase()}</figcaption>` +
            `<pre><code${codeClass}>${code}</code></pre>` +
            '</figure>'
          );
        },
      );
    },
  });
}
