import { Glob, TOML, YAML, file, markdown, write } from 'bun';
import { evaluate } from '@mdx-js/mdx';
import { h } from 'preact';
import * as preactJsxRuntime from 'preact/jsx-runtime';
import render from 'preact-render-to-string';
import { extname, resolve as resolvePath, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

import type {
  BuildContext,
  ContentContext,
  HtmlContext,
  HtmlInfo,
  HtmlTransformer,
  HummingbunPlugin,
  Post,
  SiteConfig,
  SiteConfigBase,
  StaticFile,
  TemplateConfig,
} from './types';
import {
  islandScriptFile,
  stripHtml,
  toArray,
  toBoolean,
} from './helpers/helpers';
import {
  applyConfigHooks,
  applySideEffectHook,
  applyStaticFileHooks,
  applyTransform,
  normalizePlugins,
} from './plugins';
import writePaginated from './writePaginated';
import buildTaxonomy from './buildTaxonomy';
import buildSitemap from './buildSitemap';
import buildRobotsTxt from './buildRobotsTxt';

const defaultContentExtensions = ['.md', '.mdx'];

// These frontmatter keys are consumed by the core parser or mapped onto Post
// fields with a specific type. Every other key is copied onto the Post and is
// also available in `post.frontmatter`.
const coreFrontmatterKeys = new Set([
  'title',
  'date',
  'slug',
  'body',
  'description',
  'image',
  'authorAvatar',
  'category',
  'categories',
  'tags',
  'draft',
  'type',
  'isPage',
  'menu',
  'weight',
  'island',
  'readingTime',
  'menuName',
  'menuWeight',
  'frontmatter',
]);

function normalizeContentExtensions(extensions?: string[]): string[] {
  const source =
    extensions && extensions.length > 0 ? extensions : defaultContentExtensions;
  return [
    ...new Set(
      source
        .filter((extension) => typeof extension === 'string')
        .map((extension) => {
          const trimmed = extension.trim().toLowerCase();
          return trimmed.startsWith('.') ? trimmed : `.${trimmed}`;
        })
        .filter((extension) => extension.length > 1),
    ),
  ];
}

function parseFrontmatter(raw: string): {
  frontmatter: Record<string, unknown>;
  body: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!match) return { frontmatter: {}, body: raw };

  const block = match[1] as string;
  const parsed = (
    block.includes('=') ? TOML.parse(block) : YAML.parse(block)
  ) as unknown;
  const frontmatter =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};

  return { frontmatter, body: match[2] as string };
}

async function renderMdx(
  source: string,
  absolutePath: string,
  relativePath: string,
): Promise<string> {
  try {
    const module = await evaluate(source, {
      ...preactJsxRuntime,
      baseUrl: pathToFileURL(absolutePath).href,
      development: false,
    });
    return render(h(module.default, {}));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `[hummingbun] Failed to render MDX file "${relativePath}": ${message}`,
      { cause: error },
    );
  }
}

async function writeOutput(
  distributionDir: string,
  relativePath: string,
  content: string | Uint8Array,
): Promise<void> {
  const root = resolvePath(distributionDir);
  const target = resolvePath(root, relativePath);
  if (target !== root && !target.startsWith(`${root}${sep}`)) {
    throw new Error(
      `[hummingbun] Refusing to write outside distributionDir: ${relativePath}`,
    );
  }
  await write(target, content);
}

async function hummingbunBuild<TSite extends SiteConfigBase = SiteConfig>(
  site: TSite,
  templates: TemplateConfig<TSite>,
  plugins: readonly HummingbunPlugin<TSite>[] = [],
): Promise<void> {
  const buildStartedAt = performance.now();
  const resolvedPlugins = normalizePlugins(plugins);

  // Work on a copy so menu/page updates and plugin config hooks never mutate
  // the caller's configuration object.
  const resolvedSite = { ...site } as TSite;
  const runtimeConfig = resolvedSite as SiteConfigBase;
  runtimeConfig.useKinu = runtimeConfig.useKinu ?? true;
  runtimeConfig.contentExtensions = normalizeContentExtensions(
    runtimeConfig.contentExtensions,
  );

  const context: BuildContext<TSite> = {
    site: resolvedSite,
    posts: [],
    pages: [],
    data: {},
    emitFile: async (relativePath, content) => {
      await writeOutput(resolvedSite.distributionDir, relativePath, content);
    },
  };

  await applyConfigHooks(resolvedPlugins, context);

  runtimeConfig.useKinu = runtimeConfig.useKinu ?? true;
  runtimeConfig.contentExtensions = normalizeContentExtensions(
    runtimeConfig.contentExtensions,
  );

  if (runtimeConfig.pageSize < 1) {
    throw new Error('[hummingbun] site.pageSize must be at least 1');
  }
  if (runtimeConfig.useKinu !== false && !runtimeConfig.kinuStylesheetPath) {
    throw new Error(
      '[hummingbun] site.kinuStylesheetPath is required unless site.useKinu is false',
    );
  }

  await applySideEffectHook(
    resolvedPlugins,
    'buildStart',
    (plugin) => plugin.buildStart,
    context,
  );

  // ---------- 1. Load content ----------
  const contentExtensions = runtimeConfig.contentExtensions as string[];
  const contentGlob = new Glob('**/*');

  for await (const path of contentGlob.scan(runtimeConfig.contentDir)) {
    const extension = extname(path).toLowerCase();
    if (!contentExtensions.includes(extension)) continue;

    const absolutePath = resolvePath(
      process.cwd(),
      runtimeConfig.contentDir,
      path,
    );
    const slug = path.slice(0, -extension.length);
    const raw = await file(`${runtimeConfig.contentDir}/${path}`).text();

    const contentContext: ContentContext<TSite> = {
      ...context,
      path,
      extension,
      slug,
      frontmatter: {},
    };

    let source = await applyTransform(
      resolvedPlugins,
      'transformSource',
      (plugin) => plugin.transformSource,
      raw,
      contentContext,
    );

    const parsed = parseFrontmatter(source);
    let frontmatter = parsed.frontmatter;
    const bodySource = parsed.body;
    contentContext.frontmatter = frontmatter;

    frontmatter = await applyTransform(
      resolvedPlugins,
      'transformFrontmatter',
      (plugin) => plugin.transformFrontmatter,
      frontmatter,
      contentContext,
    );
    contentContext.frontmatter = frontmatter;

    if (toBoolean(frontmatter.draft)) continue;

    source = await applyTransform(
      resolvedPlugins,
      'transformMarkdown',
      (plugin) => plugin.transformMarkdown,
      bodySource,
      contentContext,
    );

    let html =
      extension === '.mdx'
        ? await renderMdx(source, absolutePath, path)
        : markdown.html(source);

    html = await applyTransform(
      resolvedPlugins,
      'transformBody',
      (plugin) => plugin.transformBody,
      html,
      contentContext,
    );

    const title = String(frontmatter.title || slug);
    const words = stripHtml(html).split(/\s+/).filter(Boolean).length;
    const customFields = Object.fromEntries(
      Object.entries(frontmatter).filter(
        ([key]) => !coreFrontmatterKeys.has(key),
      ),
    );

    const entry: Post = {
      ...customFields,
      title,
      date: String(frontmatter.date ?? ''),
      slug,
      body: html,
      description: String(frontmatter.description ?? ''),
      image: String(frontmatter.image ?? ''),
      authorAvatar: String(
        frontmatter.authorAvatar ?? runtimeConfig.authorAvatar,
      ),
      categories: toArray(frontmatter.category ?? frontmatter.categories),
      tags: toArray(frontmatter.tags),
      readingTime: Math.max(1, Math.ceil(words / 200)),
      isPage: frontmatter.type === 'page' || toBoolean(frontmatter.isPage),
      island:
        typeof frontmatter.island === 'string' ? frontmatter.island : undefined,
      menuName: frontmatter.menu === 'main' ? title : undefined,
      menuWeight:
        typeof frontmatter.weight === 'number' ? frontmatter.weight : undefined,
      frontmatter,
    };

    contentContext.post = entry;
    const transformedEntry = await applyTransform(
      resolvedPlugins,
      'transformPost',
      (plugin) => plugin.transformPost,
      entry,
      contentContext,
    );
    contentContext.post = transformedEntry;

    if (transformedEntry.isPage) {
      context.pages.push(transformedEntry);
    } else {
      context.posts.push(transformedEntry);
    }
  }

  await applySideEffectHook(
    resolvedPlugins,
    'contentLoaded',
    (plugin) => plugin.contentLoaded,
    context,
  );

  const posts = context.posts;
  const pages = context.pages;

  // ---------- 2. Menu ----------
  const pageMenu = pages
    .filter((page) => page.menuName)
    .sort((a, b) => (b.menuWeight ?? 0) - (a.menuWeight ?? 0))
    .map((page) => ({
      name: page.menuName as string,
      url: `/${page.slug}.html`,
    }));

  runtimeConfig.menu = await applyTransform(
    resolvedPlugins,
    'menu',
    (plugin) => plugin.menu,
    [...runtimeConfig.menu, ...pageMenu],
    context,
  );

  // ---------- 3. Island entrypoints ----------
  runtimeConfig.islandEntrypoints = await applyTransform(
    resolvedPlugins,
    'islands',
    (plugin) => plugin.islands,
    [...(runtimeConfig.islandEntrypoints ?? [])],
    context,
  );

  // ---------- 4. Sort newest first ----------
  posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  pages.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const transformHtml: HtmlTransformer = (html, info) =>
    applyTransform(
      resolvedPlugins,
      'transformHtml',
      (plugin) => plugin.transformHtml,
      html,
      { ...context, ...info } as HtmlContext<TSite>,
    );

  // ---------- 5. Render posts and standalone pages ----------
  for (let index = 0; index < posts.length; index++) {
    const post = posts[index] as Post;
    const html =
      '<!doctype html>' +
      render(
        <templates.PostTemplate
          site={resolvedSite}
          post={post}
          previous={posts[index + 1]}
          next={posts[index - 1]}
        />,
      );
    const transformedHtml = await transformHtml(html, {
      path: `${post.slug}.html`,
      kind: 'post',
      post,
    });
    await writeOutput(
      runtimeConfig.distributionDir,
      `${post.slug}.html`,
      transformedHtml,
    );
  }

  for (const page of pages) {
    const html =
      '<!doctype html>' +
      render(<templates.PostTemplate site={resolvedSite} post={page} />);
    const transformedHtml = await transformHtml(html, {
      path: `${page.slug}.html`,
      kind: 'page',
      post: page,
    });
    await writeOutput(
      runtimeConfig.distributionDir,
      `${page.slug}.html`,
      transformedHtml,
    );
  }

  // ---------- 6. Paginated listings ----------
  await writePaginated({
    site: resolvedSite,
    templates,
    basePath: '',
    title: 'Posts',
    items: posts,
    transformHtml,
  });

  const categoryNames = await buildTaxonomy({
    site: resolvedSite,
    templates,
    posts,
    label: 'categories',
    key: 'categories',
    transformHtml,
  });

  const tagNames = await buildTaxonomy({
    site: resolvedSite,
    templates,
    posts,
    label: 'tags',
    key: 'tags',
    transformHtml,
  });

  const notFoundHtml =
    '<!doctype html>' +
    render(<templates.NotFoundTemplate site={resolvedSite} />);
  const transformedNotFoundHtml = await transformHtml(notFoundHtml, {
    path: '404.html',
    kind: 'not-found',
  });
  await writeOutput(
    runtimeConfig.distributionDir,
    '404.html',
    transformedNotFoundHtml,
  );

  // ---------- 7. Sitemap and robots ----------
  await buildSitemap({
    site: resolvedSite,
    posts,
    pages,
    categoryNames,
    tagNames,
    transformEntries: (entries) =>
      applyTransform(
        resolvedPlugins,
        'sitemap',
        (plugin) => plugin.sitemap,
        entries,
        context,
      ),
  });

  await buildRobotsTxt({
    site: resolvedSite,
    transform: (text) =>
      applyTransform(
        resolvedPlugins,
        'robotsTxt',
        (plugin) => plugin.robotsTxt,
        text,
        context,
      ),
  });

  // ---------- 8. Copy static assets and styles ----------
  const staticGlob = new Glob('**/*');
  for await (const path of staticGlob.scan(runtimeConfig.staticDir)) {
    const src = file(`${runtimeConfig.staticDir}/${path}`);
    if (!(await src.exists())) continue;
    const staticFile: StaticFile = {
      path,
      content: new Uint8Array(await src.arrayBuffer()),
    };
    const finalFile = await applyStaticFileHooks(
      resolvedPlugins,
      staticFile,
      context,
    );
    if (!finalFile) continue;
    await writeOutput(
      runtimeConfig.distributionDir,
      finalFile.path,
      finalFile.content,
    );
  }

  const styleSheets: string[] = [];
  if (runtimeConfig.useKinu !== false) {
    styleSheets.push(
      await file(runtimeConfig.kinuStylesheetPath as string).text(),
    );
  }
  styleSheets.push(await file(runtimeConfig.stylesheetPath).text());

  const styles = await applyTransform(
    resolvedPlugins,
    'styles',
    (plugin) => plugin.styles,
    styleSheets.join('\n'),
    context,
  );
  await writeOutput(runtimeConfig.distributionDir, 'styles.css', styles);

  // ---------- 9. Bundle islands ----------
  for (const entrypoint of runtimeConfig.islandEntrypoints ?? []) {
    const islandBuild = await Bun.build({
      entrypoints: [entrypoint],
      outdir: runtimeConfig.distributionDir,
      naming: islandScriptFile(entrypoint),
      target: 'browser',
      minify: true,
    });

    if (!islandBuild.success) {
      throw new Error(islandBuild.logs.map((log) => log.message).join('\n'));
    }
  }

  await applySideEffectHook(
    resolvedPlugins,
    'buildEnd',
    (plugin) => plugin.buildEnd,
    context,
  );

  const buildDurationMs = performance.now() - buildStartedAt;
  console.log(`Build completed in ${(buildDurationMs / 1000).toFixed(2)}s`);
}

export default hummingbunBuild;
