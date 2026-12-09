"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseUrl } from "./env";

/** Browser client. Only used for the photo upload (see CLAUDE.md). */
export function browserClient() {
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
