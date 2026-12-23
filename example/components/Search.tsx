import { useState } from 'preact/hooks';

type SearchEntry = {
  title: string;
  url: string;
  description: string;
  kind: 'post' | 'page' | 'collection';
  tags: string[];
  text: string;
};

type SearchProps = {
  src?: string;
  placeholder?: string;
};

function Search({
  src = '/search-index.json',
  placeholder = 'Search',
}: SearchProps) {
  const [query, setQuery] = useState('');
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    'idle',
  );

  const loadIndex = () => {
    if (status === 'loading' || status === 'ready') return;
    setStatus('loading');
    fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<SearchEntry[]>;
      })
      .then((data) => {
        setEntries(data);
        setStatus('ready');
      })
      .catch(() => {
        setStatus('error');
      });
  };

  const normalized = query.trim().toLowerCase();
  const results =
    normalized && entries
      ? entries
          .filter((entry) =>
            `${entry.title} ${entry.description} ${entry.tags.join(' ')} ${entry.text}`
              .toLowerCase()
              .includes(normalized),
          )
          .slice(0, 6)
      : [];

  return (
    <div class="site-search-island">
      <input
        class="site-search-input"
        type="search"
        value={query}
        placeholder={placeholder}
        aria-label={placeholder}
        onFocus={loadIndex}
        onInput={(event) => {
          loadIndex();
          setQuery(event.currentTarget.value);
        }}
      />
      {query.trim() && (
        <div class="site-search-results">
          {status === 'loading' && (
            <p class="site-search-status">Loading search index…</p>
          )}
          {status === 'error' && (
            <p class="site-search-status">Could not load the search index.</p>
          )}
          {status === 'ready' && results.length === 0 && (
            <p class="site-search-status">No matches.</p>
          )}
          {results.map((entry) => (
            <a key={entry.url} class="site-search-result" href={entry.url}>
              <span class="site-search-result-title">{entry.title}</span>
              <span class="site-search-result-kind">{entry.kind}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export default Search;
export type { SearchEntry, SearchProps };
