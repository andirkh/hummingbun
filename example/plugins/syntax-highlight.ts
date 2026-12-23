import hljs from 'highlight.js/lib/common';
import { definePlugin, type HummingbunPlugin } from 'hummingbun';

const preCodePattern =
  /<pre><code(?: class="language-([^"]+)")?>([\s\S]*?)<\/code><\/pre>/g;

const languageAliases: Record<string, string> = {
  bash: 'bash',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  css: 'css',
  html: 'xml',
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  json: 'json',
  jsonc: 'json',
  json5: 'json',
  md: 'markdown',
  mdx: 'markdown',
  ts: 'typescript',
  tsx: 'typescript',
  toml: 'ini',
  yml: 'yaml',
  yaml: 'yaml',
};

function decodeCodeEntities(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&');
}

function highlightCode(code: string, language: string | undefined): string {
  if (!language) return code;

  const requested = language.toLowerCase();
  if (requested === 'text' || requested === 'txt' || requested === 'plaintext') {
    return code;
  }

  const resolved = languageAliases[requested] ?? requested;
  const source = decodeCodeEntities(code);

  if (hljs.getLanguage(resolved)) {
    return hljs.highlight(source, {
      language: resolved,
      ignoreIllegals: true,
    }).value;
  }

  return hljs.highlightAuto(source).value;
}

/**
 * Adds build-time syntax highlighting to every fenced code block that names a
 * language. `code-blocks.ts` runs after this and wraps the highlighted block
 * in its labelled frame; colors live in `static/main.css`.
 */
export function syntaxHighlightPlugin(): HummingbunPlugin {
  return definePlugin({
    name: 'example:syntax-highlight',
    transformBody(html) {
      return html.replace(
        preCodePattern,
        (_match, language: string | undefined, code: string) => {
          const highlighted = highlightCode(code, language);
          const codeClass = language ? ` class="language-${language}"` : '';
          return `<pre><code${codeClass}>${highlighted}</code></pre>`;
        },
      );
    },
  });
}
