export function getBackendApiUrl(path: string): string {
  const baseUrl = (
    process.env.NARAKARSA_API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:4000"
  )
    .trim()
    .replace(/\/+$/, "");

  return `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}
