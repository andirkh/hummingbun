import { render } from 'preact';
import type { ComponentType } from 'preact';

type IslandRegistry = Record<string, ComponentType<any>>;

const mounted = new WeakSet<HTMLElement>();

function readIslandProps(element: HTMLElement): Record<string, unknown> {
  const raw = element.dataset.props;
  if (!raw) return {};

  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    console.warn(
      `[hummingbun] data-props on island "${element.dataset.island}" must be a JSON object`,
    );
  } catch (error) {
    console.warn(
      `[hummingbun] Invalid data-props on island "${element.dataset.island}"`,
      error,
    );
  }

  return {};
}

/**
 * Mount every `[data-island]` element inside `root` with the matching
 * component from `registry`. `data-props` must contain a JSON object.
 */
function mountIslands(registry: IslandRegistry, root: ParentNode = document) {
  for (const element of root.querySelectorAll<HTMLElement>('[data-island]')) {
    if (mounted.has(element)) continue;

    const name = element.dataset.island;
    if (!name) continue;

    const Island = Object.prototype.hasOwnProperty.call(registry, name)
      ? registry[name]
      : undefined;
    if (!Island) {
      console.warn(
        `[hummingbun] Unknown island "${name}". Registered islands: ${
          Object.keys(registry).join(', ') || '(none)'
        }`,
      );
      continue;
    }

    // Preact appends when the container already has DOM children, so clear the
    // static fallback markup before mounting the island.
    mounted.add(element);
    element.replaceChildren();
    render(<Island {...readIslandProps(element)} />, element);
  }
}

export { mountIslands };
export type { IslandRegistry };
