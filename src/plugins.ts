import type {
  BuildContext,
  HummingbunPlugin,
  MaybePromise,
  SiteConfig,
  SiteConfigBase,
  StaticFile,
} from "./types";

const enforceOrder = {
  pre: 0,
  normal: 1,
  post: 2,
} as const;

/**
 * Put plugins in execution order. `enforce: "pre"` plugins come first,
 * `enforce: "post"` plugins come last, and the array order is kept otherwise.
 */
function normalizePlugins<TSite extends SiteConfigBase>(
  plugins: readonly HummingbunPlugin<TSite>[] = [],
): HummingbunPlugin<TSite>[] {
  return plugins
    .map((plugin, index) => ({ plugin, index }))
    .filter(({ plugin }) => Boolean(plugin))
    .sort((a, b) => {
      const order =
        enforceOrder[a.plugin.enforce ?? "normal"] -
        enforceOrder[b.plugin.enforce ?? "normal"];
      return order || a.index - b.index;
    })
    .map(({ plugin }) => plugin);
}

async function runPluginHook<TResult>(
  plugin: { name: string },
  hookName: string,
  callback: () => MaybePromise<TResult>,
): Promise<TResult> {
  try {
    return await callback();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `[hummingbun] Plugin "${plugin.name}" failed in "${hookName}": ${message}`,
      { cause: error },
    );
  }
}

/**
 * Run a value-transforming hook through every plugin. Returning `undefined`
 * keeps the previous value; any other return value replaces it.
 */
async function applyTransform<TSite extends SiteConfigBase, TPayload, TContext>(
  plugins: readonly HummingbunPlugin<TSite>[],
  hookName: string,
  select: (
    plugin: HummingbunPlugin<TSite>,
  ) =>
    | ((payload: TPayload, ctx: TContext) => MaybePromise<TPayload | void>)
    | undefined,
  payload: TPayload,
  context: TContext,
): Promise<TPayload> {
  let value = payload;
  for (const plugin of plugins) {
    const hook = select(plugin);
    if (!hook) continue;
    const result = await runPluginHook(plugin, hookName, () =>
      hook(value, context),
    );
    if (result !== undefined) value = result;
  }
  return value;
}

async function applySideEffectHook<TSite extends SiteConfigBase, TContext>(
  plugins: readonly HummingbunPlugin<TSite>[],
  hookName: string,
  select: (
    plugin: HummingbunPlugin<TSite>,
  ) => ((ctx: TContext) => MaybePromise<void>) | undefined,
  context: TContext,
): Promise<void> {
  for (const plugin of plugins) {
    const hook = select(plugin);
    if (!hook) continue;
    await runPluginHook(plugin, hookName, () => hook(context));
  }
}

async function applyConfigHooks<TSite extends SiteConfigBase>(
  plugins: readonly HummingbunPlugin<TSite>[],
  context: BuildContext<TSite>,
): Promise<void> {
  for (const plugin of plugins) {
    if (!plugin.config) continue;
    const patch = await runPluginHook(plugin, "config", () =>
      plugin.config!(context.site, context),
    );
    if (patch) Object.assign(context.site, patch);
  }
}

async function applyStaticFileHooks<TSite extends SiteConfigBase>(
  plugins: readonly HummingbunPlugin<TSite>[],
  file: StaticFile,
  context: BuildContext<TSite>,
): Promise<StaticFile | null> {
  let current: StaticFile | null = file;
  for (const plugin of plugins) {
    if (!current) break;
    const hook = plugin.transformStaticFile;
    if (!hook) continue;
    const input: StaticFile = current;
    const result: StaticFile | null | void = await runPluginHook(
      plugin,
      "transformStaticFile",
      () => hook(input, context),
    );
    if (result === null) current = null;
    else if (result !== undefined) current = result;
  }
  return current;
}

/**
 * Helper for plugin authors. It is an identity function that gives TypeScript
 * a place to infer the plugin's site-config type.
 */
function definePlugin<TSite extends SiteConfigBase = SiteConfig>(
  plugin: HummingbunPlugin<TSite>,
): HummingbunPlugin<TSite> {
  return plugin;
}

export {
  applyConfigHooks,
  applySideEffectHook,
  applyStaticFileHooks,
  applyTransform,
  definePlugin,
  normalizePlugins,
};
