import { createClient } from "npm:@supabase/supabase-js@2";

type FleetMode = "operational" | "admin";

interface SessionRequest {
  mode?: FleetMode;
  password?: string;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function safeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

function getModeConfiguration(mode: FleetMode) {
  if (mode === "admin") {
    return {
      passwordSecret: "FLEET_ADMIN_PASSWORD",
      email: "fleet-admin@localhost.com",
    };
  }

  return {
    passwordSecret: "FLEET_OPERATIONAL_PASSWORD",
    email: "fleet-operational@localhost.com",
  };
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Método não permitido." }, 405);
  }

  let payload: SessionRequest;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Corpo da requisição inválido." }, 400);
  }

  if (
    (payload.mode !== "operational" && payload.mode !== "admin") ||
    typeof payload.password !== "string"
  ) {
    return jsonResponse({ error: "Modo ou senha inválidos." }, 400);
  }

  const configuration = getModeConfiguration(payload.mode);
  const expectedPassword = Deno.env.get(configuration.passwordSecret);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (
    !expectedPassword ||
    !supabaseUrl ||
    !serviceRoleKey ||
    !anonKey
  ) {
    return jsonResponse(
      { error: "Configuração de autenticação incompleta." },
      500,
    );
  }

  if (!safeEqual(payload.password, expectedPassword)) {
    return jsonResponse({ error: "Senha inválida." }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const { data: userList, error: listError } =
    await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });

  if (listError) {
    return jsonResponse({ error: "Falha ao consultar conta compartilhada." }, 500);
  }

  const existingUser = userList.users.find(
    (user) => user.email === configuration.email,
  );

  if (existingUser) {
    const { error: updateError } =
      await adminClient.auth.admin.updateUserById(existingUser.id, {
        password: expectedPassword,
        app_metadata: { fleet_role: payload.mode },
        email_confirm: true,
      });

    if (updateError) {
      return jsonResponse({ error: "Falha ao configurar conta compartilhada." }, 500);
    }
  } else {
    const { error: createError } =
      await adminClient.auth.admin.createUser({
        email: configuration.email,
        password: expectedPassword,
        email_confirm: true,
        app_metadata: { fleet_role: payload.mode },
      });

    if (createError) {
      return jsonResponse({ error: "Falha ao criar conta compartilhada." }, 500);
    }
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false },
  });
  const { data, error } = await authClient.auth.signInWithPassword({
    email: configuration.email,
    password: expectedPassword,
  });

  if (error || !data.session) {
    return jsonResponse({ error: "Falha ao iniciar sessão." }, 401);
  }

  return jsonResponse({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_in: data.session.expires_in,
    token_type: data.session.token_type,
    user: data.user,
  });
});
