import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../types/database";

interface SupabaseEnvironment {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

const environment = import.meta.env as SupabaseEnvironment;
const supabaseUrl = environment.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey =
  environment.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

if (!supabaseUrl || !supabasePublishableKey) {
  const missingVariables = [
    !supabaseUrl && "VITE_SUPABASE_URL",
    !supabasePublishableKey && "VITE_SUPABASE_PUBLISHABLE_KEY",
  ].filter((variable): variable is string => Boolean(variable));

  throw new Error(
    `Configuração do Supabase incompleta. Defina ${missingVariables.join(", ")} no arquivo .env.local.`,
  );
}

export const supabase = createClient<Database>(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  },
);
