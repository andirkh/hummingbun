import type { HummingbunPlugin } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';
import { codeBlocksPlugin } from './code-blocks';
import { mathPlugin } from './math';
import { searchIndexPlugin } from './search-index';
import { syntaxHighlightPlugin } from './syntax-highlight';
import { tocPlugin } from './toc';

/**
 * All example plugins are plain objects returned by factory functions. The
 * build runs them in this order (unless a plugin sets `enforce`).
 */
export const plugins: HummingbunPlugin<ExampleSiteConfig>[] = [
  searchIndexPlugin(),
  syntaxHighlightPlugin(),
  codeBlocksPlugin(),
  tocPlugin(),
  mathPlugin(),
];
