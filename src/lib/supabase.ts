import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseConfig } from "@/lib/env";
import { isSandboxMode } from "@/lib/sandbox";

let adminClient: SupabaseClient | null = null;

export async function getSupabaseServerClient() {
  if (isSandboxMode()) {
    throw new Error("Supabase access is disabled in the local design sandbox.");
  }

  const cookieStore = await cookies();
  const config = getSupabaseConfig();

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot set cookies during render.
        }
      },
    },
  });
}

export function getSupabaseAdminClient() {
  if (isSandboxMode()) {
    throw new Error("Database writes are disabled in the local design sandbox.");
  }

  if (!adminClient) {
    const config = getSupabaseConfig();
    adminClient = createClient(config.url, config.serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return adminClient;
}
