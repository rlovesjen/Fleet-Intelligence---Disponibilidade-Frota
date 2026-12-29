import { supabase } from "./client";

export type FleetAccessMode = "admin";

interface FleetSessionResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  user: unknown;
}

function getFleetMode(
  appMetadata: Record<string, unknown> | undefined,
): FleetAccessMode | null {
  const role = appMetadata?.fleet_role;
  return role === "admin" ? "admin" : null;
}

export const authSessionService = {
  subscribe(callback: (mode: FleetAccessMode | null) => void): () => void {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const mode = getFleetMode(session?.user.app_metadata);

      callback(mode);
    });

    return () => subscription.unsubscribe();
  },

  async restoreSession(): Promise<FleetAccessMode | null> {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) throw new Error(error.message);
    if (!session) return null;

    const mode = getFleetMode(session.user.app_metadata);
    if (!mode) {
      await supabase.auth.signOut();
      return null;
    }

    const expiresAt = session.expires_at ?? 0;
    if (expiresAt <= Math.floor(Date.now() / 1000) + 300) {
      const { data, error: refreshError } =
        await supabase.auth.refreshSession();
      if (refreshError) {
        await supabase.auth.signOut();
        throw new Error(
          "Não foi possível renovar a sessão. Autentique novamente.",
        );
      }

      const refreshedMode = getFleetMode(data.session?.user.app_metadata);
      if (!refreshedMode) {
        await supabase.auth.signOut();
        return null;
      }

      return refreshedMode;
    }

    return mode;
  },

  async startAdminSession(password: string) {
    const { data, error } = await supabase.functions.invoke<FleetSessionResponse>(
      "fleet-session",
      { body: { password } },
    );

    if (error) throw new Error(error.message);
    if (!data) throw new Error("O servidor não retornou uma sessão.");

    const { error: sessionError } = await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    });

    if (sessionError) throw new Error(sessionError.message);

  },

  async endSession(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },
};
