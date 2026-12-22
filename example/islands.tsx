import { mountIslands } from 'hummingbun/islands';
import Counter from './components/Counter';
import Search from './components/Search';

const registry = { counter: Counter, search: Search };

function mount() {
  mountIslands(registry);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount);
} else {
  mount();
}
