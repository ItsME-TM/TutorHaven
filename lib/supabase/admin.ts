import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

const serviceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? "";

export const isAdminClientConfigured = supabaseUrl !== "" && serviceRoleKey !== "";

/**
 * Service-role client. Bypasses RLS, so only use it on the server after
 * checking who the caller is (admin actions, tracking, reports, account delete).
 */
export function adminClient(): SupabaseClient {
  if (!isAdminClientConfigured) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set (see README: Supabase setup).");
  }
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
