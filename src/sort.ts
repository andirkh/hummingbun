import type { Post, SortOrder, SortSpec } from "./types";

type ParsedSort =
  | { key: string; order: SortOrder }
  | { comparator: (a: Post, b: Post) => number };

function defaultSortOrder(key: string): SortOrder {
  return key === "date" || key === "weight" ? "desc" : "asc";
}

function parseSort(spec?: SortSpec): ParsedSort {
  if (!spec) return { key: "date", order: "desc" };
  if (typeof spec === "function") return { comparator: spec };
  if (typeof spec === "string") {
    const match = /^(.*)-(asc|desc)$/.exec(spec);
    if (match) {
      return { key: match[1] as string, order: match[2] as SortOrder };
    }
    return { key: spec, order: defaultSortOrder(spec) };
  }
  const key = "key" in spec ? spec.key : spec.by;
  return { key, order: spec.order ?? defaultSortOrder(key) };
}

function sortValue(post: Post, key: string): number | string {
  if (key === "date") {
    const time = Date.parse(post.date);
    return Number.isNaN(time) ? 0 : time;
  }
  if (key === "weight") {
    const raw = post.weight ?? post.frontmatter.weight;
    const value = typeof raw === "number" ? raw : Number(raw);
    return Number.isFinite(value) ? value : 0;
  }
  if (key === "title") return post.title;
  if (key === "slug") return post.slug;

  const ownValue = Object.prototype.hasOwnProperty.call(post, key)
    ? post[key]
    : undefined;
  const raw = ownValue ?? post.frontmatter[key];
  if (typeof raw === "number") return raw;
  if (raw instanceof Date) return raw.getTime();
  if (Array.isArray(raw)) return raw.join(",");
  return raw === undefined || raw === null ? "" : String(raw);
}

function compareSortValues(a: number | string, b: number | string): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b));
}

function sortPosts(posts: Post[], spec?: SortSpec): Post[] {
  const parsed = parseSort(spec);
  const sorted = [...posts];
  if ("comparator" in parsed) {
    sorted.sort(parsed.comparator);
    return sorted;
  }
  sorted.sort((a, b) => {
    const comparison = compareSortValues(
      sortValue(a, parsed.key),
      sortValue(b, parsed.key),
    );
    return parsed.order === "desc" ? -comparison : comparison;
  });
  return sorted;
}

export { parseSort, sortPosts };
