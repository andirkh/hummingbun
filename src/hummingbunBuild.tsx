import { Glob, file, markdown } from 'bun';
import { evaluate } from '@mdx-js/mdx';
import { h } from 'preact';
import * as preactJsxRuntime from 'preact/jsx-runtime';
import render from 'preact-render-to-string';
import { extname, isAbsolute, relative, resolve as resolvePath, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ComponentType } from 'preact';

import type {
  BuildContext,
  BundledIsland,
  ContentContext,
  EntryTemplateComponent,
  FrontmatterContext,
  FrontmatterResult,
  HtmlContext,
  HtmlInfo,
  HtmlKind,
  HtmlTransformer,
  HummingbunPlugin,
  MdxOptions,
  Post,
  PostPageProps,
  SitemapCollection,
  SitemapTaxonomy,
  SiteConfig,
  SiteConfigBase,
  StaticFile,
  TemplateConfig,
  TemplateResolutionContext,
} from './types';
import {
  applyBundledIslandHooks,
  applyConfigHooks,
  applyFrontmatterParserHooks,
  applyRendererHooks,
  applySideEffectHook,
  applyStaticFileHooks,
  applyTransform,
  normalizePlugins,
} from './plugins';
import {
  applySiteDefaults,
  resolveCollections,
  resolvePostsIndex,
  resolveTaxonomies,
} from './config';
import { parseFrontmatter } from './frontmatter';
import { sortPosts } from './sort';
import { writeInside, writeOutput } from './output';
import {
  entryOutputPath,
  entryUrl,
  islandScriptFile,
  outputFileName,
  stripHtml,
  toArray,
  toBoolean,
} from './helpers/helpers';
import writePaginated from './writePaginated';
import buildTaxonomy from './buildTaxonomy';
import buildSitemap from './buildSitemap';
import buildRobotsTxt from './buildRobotsTxt';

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
  'collection',
  'template',
  'frontmatter',
]);

function normalizeParsedFrontmatter(
  result: unknown,
  fallbackBody: string,
): FrontmatterResult {
  if (!result || typeof result !== 'object') {
    return { frontmatter: {}, body: fallbackBody };
  }
  const value = result as { frontmatter?: unknown; body?: unknown };
  const frontmatter =
    value.frontmatter &&
    typeof value.frontmatter === 'object' &&
    !Array.isArray(value.frontmatter)
      ? (value.frontmatter as Record<string, unknown>)
      : {};
  return {
    frontmatter,
    body: typeof value.body === 'string' ? value.body : fallbackBody,
  };
}

async function renderMdx(
  source: string,
  absolutePath: string,
  relativePath: string,
  options?: MdxOptions,
): Promise<string> {
  try {
    const module = await evaluate(source, {
      ...preactJsxRuntime,
      baseUrl: pathToFileURL(absolutePath).href,
      development: false,
      remarkPlugins: options?.remarkPlugins,
      rehypePlugins: options?.rehypePlugins,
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

const textIslandKinds = new Set(['entry-point', 'chunk', 'sourcemap', 'html']);
const textIslandExtensions = [
  '.js',
  '.mjs',
  '.cjs',
  '.map',
  '.json',
  '.css',
  '.html',
  '.htm',
  '.txt',
  '.xml',
  '.svg',
  '.md',
];

function maybeDecodeText(
  bytes: Uint8Array,
  path: string,
  kind?: string,
): string | Uint8Array {
  const lowerPath = path.toLowerCase();
  const isText =
    (kind !== undefined && textIslandKinds.has(kind)) ||
    textIslandExtensions.some((extension) => lowerPath.endsWith(extension));
  if (!isText) return bytes;
  try {
    return new TextDecoder('utf-8', {
      fatal: true,
      ignoreBOM: true,
    }).decode(bytes);
  } catch {
    return bytes;
  }
}

function getOwn<T>(
  record: Record<string, T> | undefined,
  key: string,
): T | undefined {
  return record && Object.prototype.hasOwnProperty.call(record, key)
    ? record[key]
    : undefined;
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
  const initialSite = { ...site } as TSite;
  if (Array.isArray(initialSite.menu)) {
    initialSite.menu = [...initialSite.menu];
  }
  if (Array.isArray(initialSite.islandEntrypoints)) {
    initialSite.islandEntrypoints = [...initialSite.islandEntrypoints];
  }
  const resolvedSite = applySiteDefaults(initialSite);
  const runtimeConfig = resolvedSite as SiteConfigBase;

  const context: BuildContext<TSite> = {
    site: resolvedSite,
    posts: [],
    pages: [],
    collections: Object.create(null) as Record<string, Post[]>,
    drafts: [],
    data: {},
    emitFile: async (relativePath, content) => {
      await writeOutput(resolvedSite.distributionDir, relativePath, content);
    },
    emitFileTo: async (directory, relativePath, content) => {
      const root = resolvePath(directory);
      const approvedDirectories = [
        resolvePath(resolvedSite.distributionDir),
        ...(runtimeConfig.extraOutputDirs ?? [])
          .filter((entry): entry is string => typeof entry === 'string')
          .map((entry) => resolvePath(entry)),
      ];
      if (!approvedDirectories.includes(root)) {
        throw new Error(
          `[hummingbun] Refusing to write to unapproved output directory: ${directory}`,
        );
      }
      await writeInside(root, relativePath, content, directory);
    },
  };

  await applyConfigHooks(resolvedPlugins, context);

  applySiteDefaults(runtimeConfig);

  if (
    !Number.isFinite(runtimeConfig.pageSize) ||
    runtimeConfig.pageSize < 1
  ) {
    throw new Error('[hummingbun] site.pageSize must be at least 1');
  }
  if (runtimeConfig.useKinu !== false && !runtimeConfig.kinuStylesheetPath) {
    throw new Error(
      '[hummingbun] site.kinuStylesheetPath is required unless site.useKinu is false',
    );
  }

  let taxonomyDefinitions = resolveTaxonomies(runtimeConfig.taxonomies);
  let collectionDefinitions = resolveCollections(runtimeConfig.collections);
  runtimeConfig.taxonomies = taxonomyDefinitions;
  runtimeConfig.collections = collectionDefinitions;

  await applySideEffectHook(
    resolvedPlugins,
    'buildStart',
    (plugin) => plugin.buildStart,
    context,
  );

  // ---------- 1. Load content ----------
  const contentExtensions = runtimeConfig.contentExtensions as string[];
  const contentGlob = new Glob('**/*');
  const includeDrafts = runtimeConfig.includeDrafts === true;
  const readingTimeWpm = runtimeConfig.readingTimeWpm as number;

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
      isDraft: false,
    };

    let source = await applyTransform(
      resolvedPlugins,
      'transformSource',
      (plugin) => plugin.transformSource,
      raw,
      contentContext,
    );

    const frontmatterContext: FrontmatterContext = {
      path,
      extension,
      slug,
    };
    let parsed: FrontmatterResult | undefined;
    const pluginParsed = await applyFrontmatterParserHooks(
      resolvedPlugins,
      source,
      contentContext,
    );
    if (pluginParsed) {
      parsed = normalizeParsedFrontmatter(pluginParsed, source);
    }
    if (!parsed && runtimeConfig.frontmatter?.parse) {
      const customParsed = await runtimeConfig.frontmatter.parse(
        source,
        frontmatterContext,
      );
      if (customParsed) {
        parsed = normalizeParsedFrontmatter(customParsed, source);
      }
    }
    if (!parsed) {
      const detect = runtimeConfig.frontmatter?.detect;
      const hasFrontmatter =
        detect ? (await detect(source, frontmatterContext)) !== false : true;
      parsed = hasFrontmatter
        ? parseFrontmatter(source, runtimeConfig.frontmatter)
        : { frontmatter: {}, body: source };
    }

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
    contentContext.isDraft = toBoolean(frontmatter.draft);

    source = await applyTransform(
      resolvedPlugins,
      'transformMarkdown',
      (plugin) => plugin.transformMarkdown,
      bodySource,
      contentContext,
    );

    const renderContext = {
      path,
      extension,
      slug,
      absolutePath,
      frontmatter,
    };
    let html: string;
    if (extension === '.mdx') {
      const renderedByPlugin = await applyRendererHooks(
        resolvedPlugins,
        'renderMdx',
        source,
        contentContext,
      );
      if (typeof renderedByPlugin === 'string') {
        html = renderedByPlugin;
      } else if (runtimeConfig.mdx?.render) {
        html = await runtimeConfig.mdx.render(source, renderContext);
      } else {
        html = await renderMdx(source, absolutePath, path, runtimeConfig.mdx);
      }
    } else {
      const renderedByPlugin = await applyRendererHooks(
        resolvedPlugins,
        'renderMarkdown',
        source,
        contentContext,
      );
      if (typeof renderedByPlugin === 'string') {
        html = renderedByPlugin;
      } else if (runtimeConfig.markdown?.render) {
        html = await runtimeConfig.markdown.render(source, renderContext);
      } else {
        html = markdown.html(source);
      }
    }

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
    const numericWeight =
      typeof frontmatter.weight === 'number'
        ? frontmatter.weight
        : typeof frontmatter.weight === 'string' &&
            frontmatter.weight.trim() !== '' &&
            Number.isFinite(Number(frontmatter.weight))
          ? Number(frontmatter.weight)
          : undefined;
    const collectionName =
      typeof frontmatter.collection === 'string'
        ? frontmatter.collection.trim()
        : '';
    const templateName =
      typeof frontmatter.template === 'string'
        ? frontmatter.template.trim()
        : '';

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
      readingTime: Math.max(1, Math.ceil(words / readingTimeWpm)),
      draft: contentContext.isDraft,
      isPage: frontmatter.type === 'page' || toBoolean(frontmatter.isPage),
      collection: collectionName || undefined,
      templateName: templateName || undefined,
      weight: numericWeight,
      island:
        typeof frontmatter.island === 'string' ? frontmatter.island : undefined,
      menuName: frontmatter.menu === 'main' ? title : undefined,
      menuWeight: numericWeight,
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

    const effectiveDraft =
      transformedEntry.draft === undefined
        ? contentContext.isDraft
        : toBoolean(transformedEntry.draft);
    if (effectiveDraft) {
      context.drafts.push(transformedEntry);
    }
    if (effectiveDraft && !includeDrafts) continue;

    if (transformedEntry.collection) {
      const collection = transformedEntry.collection;
      if (!context.collections[collection]) {
        context.collections[collection] = [];
      }
      context.collections[collection]!.push(transformedEntry);
    } else if (transformedEntry.isPage) {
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

  // ---------- 2. Collections ----------
  collectionDefinitions = resolveCollections(
    await applyTransform(
      resolvedPlugins,
      'collections',
      (plugin) => plugin.collections,
      collectionDefinitions,
      context,
    ),
  );
  runtimeConfig.collections = collectionDefinitions;
  const collectionByName = new Map(
    collectionDefinitions.map((definition) => [definition.name, definition]),
  );
  for (const name of Object.keys(context.collections)) {
    if (!collectionByName.has(name)) {
      throw new Error(
        `[hummingbun] Unknown content collection "${name}". Define it in site.collections or register it in a collections plugin hook.`,
      );
    }
  }

  // ---------- 3. Menu and island entrypoints ----------
  const pageMenu =
    runtimeConfig.mergePageMenu === false
      ? []
      : context.pages
          .filter((page) => page.menuName)
          .sort(
            (a, b) =>
              (b.menuWeight ?? b.weight ?? 0) -
              (a.menuWeight ?? a.weight ?? 0),
          )
          .map((page) => ({
            name: page.menuName as string,
            url: entryUrl(page.slug, runtimeConfig),
          }));

  runtimeConfig.menu = await applyTransform(
    resolvedPlugins,
    'menu',
    (plugin) => plugin.menu,
    [...(runtimeConfig.menu ?? []), ...pageMenu],
    context,
  );

  runtimeConfig.islandEntrypoints = await applyTransform(
    resolvedPlugins,
    'islands',
    (plugin) => plugin.islands,
    [...(runtimeConfig.islandEntrypoints ?? [])],
    context,
  );

  // ---------- 4. Sort ----------
  let posts = sortPosts(context.posts, runtimeConfig.sort?.posts);
  let pages = sortPosts(context.pages, runtimeConfig.sort?.pages);
  const sortedCollections = Object.create(null) as Record<string, Post[]>;
  for (const definition of collectionDefinitions) {
    sortedCollections[definition.name] = sortPosts(
      getOwn(context.collections, definition.name) ?? [],
      definition.sort ?? runtimeConfig.sort?.posts,
    );
  }
  context.posts = posts;
  context.pages = pages;
  context.collections = sortedCollections;

  const sorted = await applyTransform(
    resolvedPlugins,
    'sort',
    (plugin) => plugin.sort,
    { posts, pages, collections: sortedCollections },
    context,
  );
  posts = sorted?.posts ?? posts;
  pages = sorted?.pages ?? pages;
  context.posts = posts;
  context.pages = pages;
  context.collections = sorted?.collections ?? sortedCollections;
  const collectionEntries = context.collections;

  // ---------- 5. Taxonomies ----------
  taxonomyDefinitions = resolveTaxonomies(
    await applyTransform(
      resolvedPlugins,
      'taxonomies',
      (plugin) => plugin.taxonomies,
      taxonomyDefinitions,
      context,
    ),
  );
  runtimeConfig.taxonomies = taxonomyDefinitions;

  const transformHtml: HtmlTransformer = (html, info) =>
    applyTransform(
      resolvedPlugins,
      'transformHtml',
      (plugin) => plugin.transformHtml,
      html,
      { ...context, ...info } as HtmlContext<TSite>,
    );

  const resolveEntryTemplate = async (
    post: Post,
    collection?: string,
  ): Promise<ComponentType<PostPageProps<TSite>>> => {
    const templateName = post.templateName;
    const templateCandidate = templateName
      ? getOwn(templates.entryTemplates, templateName)
      : undefined;
    const namedTemplate =
      typeof templateCandidate === 'function' ? templateCandidate : undefined;
    const pageTemplate =
      typeof templates.PageTemplate === 'function'
        ? templates.PageTemplate
        : templates.PostTemplate;
    const fallbackTemplate = post.isPage ? pageTemplate : templates.PostTemplate;
    const defaultTemplate: EntryTemplateComponent =
      namedTemplate ?? fallbackTemplate;
    const templateContext: TemplateResolutionContext<TSite> = {
      ...context,
      post,
      isPage: post.isPage,
      templateName,
      collection,
      defaultTemplate,
    };
    const resolvedTemplate = await applyTransform(
      resolvedPlugins,
      'resolveTemplate',
      (plugin) => plugin.resolveTemplate,
      defaultTemplate,
      templateContext,
    );
    if (templateName && !namedTemplate && resolvedTemplate === fallbackTemplate) {
      throw new Error(
        `[hummingbun] Unknown entry template "${templateName}" for "${post.slug}". Add it to templates.entryTemplates or resolve one with a resolveTemplate plugin hook.`,
      );
    }
    return resolvedTemplate as ComponentType<PostPageProps<TSite>>;
  };

  // ---------- 6. Render entries ----------
  const renderEntries = async (
    entries: Post[],
    options: {
      kind: HtmlKind;
      collection?: string;
      previousNext: boolean;
    },
  ): Promise<void> => {
    for (let index = 0; index < entries.length; index++) {
      const post = entries[index] as Post;
      const EntryTemplate = await resolveEntryTemplate(
        post,
        options.collection,
      );
      const html =
        '<!doctype html>' +
        render(
          <EntryTemplate
            site={resolvedSite}
            post={post}
            previous={
              options.previousNext ? entries[index + 1] : undefined
            }
            next={options.previousNext ? entries[index - 1] : undefined}
          />,
        );
      const outputPath = entryOutputPath(post.slug, runtimeConfig.urlStyle);
      const info: HtmlInfo = {
        path: outputPath,
        kind: options.kind,
        post,
      };
      if (options.collection !== undefined) {
        info.collection = options.collection;
      }
      const transformedHtml = await transformHtml(html, info);
      await writeOutput(
        runtimeConfig.distributionDir,
        outputPath,
        transformedHtml,
      );
    }
  };

  await renderEntries(posts, { kind: 'post', previousNext: true });
  await renderEntries(pages, { kind: 'page', previousNext: false });
  for (const definition of collectionDefinitions) {
    await renderEntries(
      getOwn(collectionEntries, definition.name) ?? [],
      {
        kind: 'collection',
        collection: definition.name,
        previousNext: definition.previousNext !== false,
      },
    );
  }

  // ---------- 7. Main listing and collection listings ----------
  const postsIndex = resolvePostsIndex(runtimeConfig);
  if (postsIndex.enabled) {
    await writePaginated({
      site: resolvedSite,
      templates,
      basePath: postsIndex.basePath,
      title: postsIndex.title,
      items: posts,
      pageSize: postsIndex.pageSize,
      transformHtml,
    });
  }

  for (const definition of collectionDefinitions) {
    const listing = definition.listing;
    if (listing === false) continue;
    const listingConfig = typeof listing === 'object' ? listing : {};
    await writePaginated({
      site: resolvedSite,
      templates,
      basePath: listingConfig.basePath ?? definition.name,
      title: listingConfig.title ?? definition.title ?? definition.name,
      items: getOwn(collectionEntries, definition.name) ?? [],
      pageSize: listingConfig.pageSize ?? runtimeConfig.pageSize,
      transformHtml,
    });
  }

  // ---------- 8. Taxonomies ----------
  const taxonomyResults: SitemapTaxonomy[] = [];
  for (const taxonomy of taxonomyDefinitions) {
    if (taxonomy.enabled === false) continue;
    const names = await buildTaxonomy({
      site: resolvedSite,
      templates,
      posts,
      label: taxonomy.name,
      key: taxonomy.key ?? taxonomy.name,
      title: taxonomy.title,
      transformHtml,
    });
    taxonomyResults.push({ name: taxonomy.name, names });
  }

  // ---------- 9. 404 ----------
  if (
    runtimeConfig.generate404 !== false &&
    typeof templates.NotFoundTemplate === 'function'
  ) {
    const notFoundHtml =
      '<!doctype html>' +
      render(<templates.NotFoundTemplate site={resolvedSite} />);
    const notFoundPath = outputFileName(runtimeConfig, 'notFound');
    const transformedNotFoundHtml = await transformHtml(notFoundHtml, {
      path: notFoundPath,
      kind: 'not-found',
    });
    await writeOutput(
      runtimeConfig.distributionDir,
      notFoundPath,
      transformedNotFoundHtml,
    );
  }

  // ---------- 10. Sitemap and robots ----------
  if (runtimeConfig.generateSitemap !== false) {
    const collectionSitemap: SitemapCollection[] = collectionDefinitions
      .filter((definition) => definition.sitemap !== false)
      .map((definition) => {
        const listing =
          definition.listing === false
            ? false
            : {
                basePath:
                  (typeof definition.listing === 'object'
                    ? definition.listing.basePath
                    : undefined) ?? definition.name,
              };
        return {
          name: definition.name,
          entries: getOwn(collectionEntries, definition.name) ?? [],
          listing,
        };
      });

    await buildSitemap({
      site: resolvedSite,
      posts,
      pages,
      taxonomies: taxonomyResults,
      collections: collectionSitemap,
      mainListing: postsIndex.enabled
        ? { basePath: postsIndex.basePath }
        : false,
      transformEntries: (entries) =>
        applyTransform(
          resolvedPlugins,
          'sitemap',
          (plugin) => plugin.sitemap,
          entries,
          context,
        ),
    });
  }

  if (runtimeConfig.generateRobotsTxt !== false) {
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
  }

  // ---------- 11. Copy static assets ----------
  if (runtimeConfig.copyStatic !== false && runtimeConfig.staticDir) {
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
  }

  // ---------- 12. Styles ----------
  const styleSheets: string[] = [];
  if (runtimeConfig.useKinu !== false) {
    styleSheets.push(
      await file(runtimeConfig.kinuStylesheetPath as string).text(),
    );
  }
  if (runtimeConfig.stylesheetPath) {
    styleSheets.push(await file(runtimeConfig.stylesheetPath).text());
  }

  const styles = await applyTransform(
    resolvedPlugins,
    'styles',
    (plugin) => plugin.styles,
    styleSheets.join('\n'),
    context,
  );
  if (styles.length > 0) {
    await writeOutput(
      runtimeConfig.distributionDir,
      outputFileName(runtimeConfig, 'styles'),
      styles,
    );
  }

  // ---------- 13. Bundle islands ----------
  for (const entrypoint of runtimeConfig.islandEntrypoints ?? []) {
    const islandBuild = await Bun.build(
      {
        target: 'browser',
        minify: true,
        ...runtimeConfig.islandBuild,
        entrypoints: [entrypoint],
        outdir: runtimeConfig.distributionDir,
        naming: islandScriptFile(entrypoint),
        write: false,
      } as Bun.BuildConfig,
    );

    if (!islandBuild.success) {
      throw new Error(islandBuild.logs.map((log) => log.message).join('\n'));
    }

    const outputRoot = resolvePath(runtimeConfig.distributionDir);
    for (const artifact of islandBuild.outputs) {
      const artifactPath = resolvePath(artifact.path);
      const artifactRelative = relative(outputRoot, artifactPath);
      if (
        !artifactRelative ||
        artifactRelative === '..' ||
        artifactRelative.startsWith(`..${sep}`) ||
        isAbsolute(artifactRelative)
      ) {
        throw new Error(
          `[hummingbun] Island bundle escaped distributionDir: ${artifact.path}`,
        );
      }
      const bytes = new Uint8Array(await artifact.arrayBuffer());
      const artifactOutputPath = artifactRelative.split(sep).join('/');
      const bundle: BundledIsland = {
        path: artifactOutputPath,
        content: maybeDecodeText(bytes, artifactOutputPath, artifact.kind),
        entrypoint,
        kind: artifact.kind,
      };
      const finalBundle = await applyBundledIslandHooks(
        resolvedPlugins,
        bundle,
        context,
      );
      if (!finalBundle) continue;
      await writeOutput(
        runtimeConfig.distributionDir,
        finalBundle.path,
        finalBundle.content,
      );
    }
  }

  await applySideEffectHook(
    resolvedPlugins,
    'buildEnd',
    (plugin) => plugin.buildEnd,
    context,
  );

  if (runtimeConfig.quiet !== true) {
    const buildDurationMs = performance.now() - buildStartedAt;
    const message = `Build completed in ${(buildDurationMs / 1000).toFixed(2)}s`;
    const logger = runtimeConfig.logger;
    if (typeof logger === 'function') logger(message);
    else if (logger && typeof logger.log === 'function') logger.log(message);
    else console.log(message);
  }
}

export default hummingbunBuild;
