import { after, type NextRequest } from "next/server";
import { adminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { isBot, parseTrackParams } from "@/lib/tracking";

/**
 * Records profile views and Call / WhatsApp taps.
 * - POST: sent by the browser from <a ping="..."> on the contact buttons.
 * - GET: a 1x1 image on the profile page counts a view.
 * Neither needs client JavaScript. Bots are ignored.
 */

const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

function record(request: NextRequest) {
  const event = parseTrackParams(request.nextUrl.searchParams);
  if (!event || !isAdminClientConfigured || isBot(request.headers.get("user-agent"))) {
    return;
  }
  after(async () => {
    const db = adminClient();
    const { data: tutor } = await db
      .from("tutors")
      .select("id")
      .eq("slug", event.slug)
      .eq("status", "live")
      .maybeSingle<{ id: string }>();
    if (tutor) {
      const { error } = await db
        .from("events")
        .insert({ tutor_id: tutor.id, type: event.type, page: event.page });
      if (error) console.error("track", error.message);
    }
  });
}

export async function POST(request: NextRequest) {
  record(request);
  return new Response(null, { status: 204 });
}

export async function GET(request: NextRequest) {
  record(request);
  return new Response(PIXEL, {
    headers: { "Content-Type": "image/gif", "Cache-Control": "no-store, max-age=0" },
  });
}
