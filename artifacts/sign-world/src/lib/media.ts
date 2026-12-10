/* Resolve a public asset path against the Vite base path so media keeps working
   when the app is hosted below a sub-path (BASE_PATH != "/").
   `import.meta.env` is undefined when files run under plain Node (unit tests). */
export function assetUrl(path: string): string {
  const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  const trimmedBase = base.endsWith('/') ? base.slice(0, -1) : base;
  return `${trimmedBase}${path.startsWith('/') ? path : `/${path}`}`;
}
