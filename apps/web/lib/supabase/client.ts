import { createBrowserClient } from "@supabase/ssr";

import { getSupabasePublicConfig } from "./config";

export function createClient() {
  const config = getSupabasePublicConfig();
  if (!config) throw new Error("Supabase public configuration is missing.");

  return createBrowserClient(config.url, config.publishableKey);
}
