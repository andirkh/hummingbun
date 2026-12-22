import { mountIslands } from 'hummingbun/islands';
import { useState } from 'preact/hooks';

type CounterProps = {
  start?: number;
  step?: number;
  label?: string;
};

function Counter({ start = 0, step = 1, label = 'Count' }: CounterProps) {
  const [count, setCount] = useState(start);

  return (
    <div class="island-counter">
      <button
        type="button"
        class="island-button"
        aria-label={`Decrease ${label}`}
        onClick={() => setCount((value) => value - step)}
      >
        −
      </button>
      <output class="island-output" aria-live="polite">
        <span class="island-label">{label}</span>
        <strong>{count}</strong>
      </output>
      <button
        type="button"
        class="island-button"
        aria-label={`Increase ${label}`}
        onClick={() => setCount((value) => value + step)}
      >
        +
      </button>
      <button
        type="button"
        class="island-reset"
        onClick={() => setCount(start)}
      >
        Reset
      </button>
    </div>
  );
}

const registry = { counter: Counter };

function mount() {
  mountIslands(registry);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount);
} else {
  mount();
}
