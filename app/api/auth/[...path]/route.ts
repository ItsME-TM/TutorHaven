import { neonAuth } from "@/lib/neon-auth";

/**
 * Neon Auth's API (Better Auth), proxied through this site so the session
 * cookies stay first-party. Answers 404 while sign-in is not set up.
 */
async function handle(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const auth = neonAuth();
  if (!auth) {
    return new Response("Sign-in is not connected yet.", { status: 404 });
  }
  const handlers = auth.handler();
  const method = request.method as keyof typeof handlers;
  const handler = handlers[method];
  if (!handler) {
    return new Response(null, { status: 405 });
  }
  return handler(request, context);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
