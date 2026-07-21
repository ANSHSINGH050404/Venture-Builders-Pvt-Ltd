/**
 * Frontend public env.
 * Prefer NEXT_PUBLIC_* (Next.js). VITE_* is accepted as a documented alias for local tooling.
 */
function readPublic(key: 'API_URL' | 'SOCKET_URL', fallback: string): string {
  if (typeof process === 'undefined') return fallback;

  const nextKey = `NEXT_PUBLIC_${key}`;
  const viteKey = `VITE_${key}`;

  return (
    process.env[nextKey] ||
    process.env[viteKey] ||
    fallback
  );
}

export const env = {
  apiUrl: readPublic('API_URL', 'http://localhost:4000/api'),
  socketUrl: readPublic('SOCKET_URL', 'http://localhost:4000'),
};
