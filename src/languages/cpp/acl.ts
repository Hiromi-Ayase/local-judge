const headers = import.meta.glob<string>(
  "../../../vendor/ac-library/atcoder/*",
  {
    eager: true,
    query: "?raw",
    import: "default",
  },
);

export const atcoder: Record<string, string> = Object.fromEntries(
  Object.entries(headers).map(([path, contents]) => [
    path.slice(path.lastIndexOf("/") + 1),
    contents,
  ]),
);
