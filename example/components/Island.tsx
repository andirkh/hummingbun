import type { ComponentChildren, ComponentType } from 'preact';

type IslandProps<TProps extends object> = {
  /** Name matched against the client registry passed to `mountIslands`. */
  name: string;
  /** Component rendered at build time as the fallback and remounted in the browser. */
  component: ComponentType<TProps>;
  /**
   * Props passed to the component. They are also serialized into `data-props`,
   * so they must be JSON-serializable.
   */
  props: TProps;
  /** Optional class for the outer island element. */
  class?: string;
  /** Optional custom build-time fallback. Defaults to `<Component {...props} />`. */
  fallback?: ComponentChildren;
};

/**
 * Wraps a Preact component in the markup `mountIslands` looks for. The same
 * props are rendered at build time and serialized for the browser island.
 */
function Island<TProps extends object>({
  name,
  component: Component,
  props,
  class: className,
  fallback,
}: IslandProps<TProps>) {
  return (
    <div
      class={className}
      data-island={name}
      data-props={JSON.stringify(props)}
    >
      {fallback ?? <Component {...props} />}
    </div>
  );
}

export default Island;
export type { IslandProps };
