import { supabase } from "./client";

export type FleetAccessMode = "operational" | "admin";

interface FleetSessionResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  user: unknown;
}

const INACTIVITY_LIMIT_MS = 60 * 60 * 1000;
const ACTIVITY_EVENTS = ["mousemove", "keydown", "pointerdown", "touchstart"] as const;

let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
let activityHandler: (() => void) | null = null;

function getFleetMode(
  appMetadata: Record<string, unknown> | undefined,
): FleetAccessMode | null {
  const role = appMetadata?.fleet_role;
  return role === "operational" || role === "admin" ? role : null;
}

function clearInactivityTimer(): void {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
    inactivityTimer = null;
  }
}

function clearActivityListeners(): void {
  if (!activityHandler) return;
  ACTIVITY_EVENTS.forEach((event) =>
    window.removeEventListener(event, activityHandler!),
  );
  activityHandler = null;
}

export const authSessionService = {
  subscribe(callback: (mode: FleetAccessMode | null) => void): () => void {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const mode = getFleetMode(session?.user.app_metadata);

      if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        if (mode === "admin") {
          this.startInactivityTimer();
        } else if (mode === "operational") {
          clearInactivityTimer();
          clearActivityListeners();
        }
      } else if (event === "SIGNED_OUT") {
        clearInactivityTimer();
        clearActivityListeners();
      }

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

      if (refreshedMode === "admin") {
        this.startInactivityTimer();
      } else {
        clearInactivityTimer();
        clearActivityListeners();
      }
      return refreshedMode;
    }

    if (mode === "admin") {
      this.startInactivityTimer();
    } else {
      clearInactivityTimer();
      clearActivityListeners();
    }
    return mode;
  },

  async startSession(mode: FleetAccessMode, password: string) {
    const { data, error } = await supabase.functions.invoke<FleetSessionResponse>(
      "fleet-session",
      { body: { mode, password } },
    );

    if (error) throw new Error(error.message);
    if (!data) throw new Error("O servidor não retornou uma sessão.");

    const { error: sessionError } = await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    });

    if (sessionError) throw new Error(sessionError.message);

    if (mode === "admin") {
      this.startInactivityTimer();
    } else {
      clearInactivityTimer();
      clearActivityListeners();
    }
  },

  startInactivityTimer(): void {
    clearInactivityTimer();
    clearActivityListeners();

    activityHandler = () => {
      clearInactivityTimer();
      inactivityTimer = setTimeout(() => {
        void this.endSession();
      }, INACTIVITY_LIMIT_MS);
    };

    ACTIVITY_EVENTS.forEach((event) =>
      window.addEventListener(event, activityHandler!, { passive: true }),
    );
    activityHandler();
  },

  async endSession(): Promise<void> {
    clearInactivityTimer();
    clearActivityListeners();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },
};
