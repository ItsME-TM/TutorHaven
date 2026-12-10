import { indexNowKey } from "@/lib/indexnow";

/** Proves to IndexNow that the key belongs to this site (see lib/indexnow.ts). */
export function GET() {
  const key = indexNowKey();
  if (!key) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
