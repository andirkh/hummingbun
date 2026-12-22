import type { ComponentChildren } from 'preact';

type CalloutProps = {
  title?: string;
  tone?: 'info' | 'warn';
  children: ComponentChildren;
};

function Callout({ title = 'Note', tone = 'info', children }: CalloutProps) {
  return (
    <aside class={`mdx-callout mdx-callout-${tone}`}>
      <p class="mdx-callout-title">{title}</p>
      <div class="mdx-callout-body">{children}</div>
    </aside>
  );
}

export default Callout;
