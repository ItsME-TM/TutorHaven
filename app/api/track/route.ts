import { after, type NextRequest } from "next/server";
import { serviceDb } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/db/env";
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
  if (!event || !isDatabaseConfigured || isBot(request.headers.get("user-agent"))) {
    return;
  }
  after(async () => {
    try {
      // Only counts live tutors: the select finds nothing for any other slug.
      await serviceDb().exec(
        `insert into public.events (tutor_id, type, page)
         select id, $2, $3 from public.tutors where slug = $1 and status = 'live'`,
        [event.slug, event.type, event.page],
      );
    } catch (error) {
      console.error("track", error);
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
