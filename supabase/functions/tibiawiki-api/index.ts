import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getRoutePath(url: URL): string {
  return url.pathname.replace(/^\/functions\/v1/, "").replace(/^\/tibiawiki-api/, "") || "/";
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const route = getRoutePath(url);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return jsonResponse(500, { error: "Supabase environment not configured." });
  }
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (req.method === "GET" && route === "/health") {
    const { data, error } = await supabase.rpc("tibiawiki_health");
    if (error) return jsonResponse(500, { error: error.message });
    return jsonResponse(200, data);
  }

  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ") || auth.length <= 7) {
    return jsonResponse(401, { error: "Unauthorized." });
  }
  const token = auth.slice(7).trim();
  if (token.length < 32) {
    return jsonResponse(401, { error: "Unauthorized." });
  }
  const tokenHash = await sha256Hex(token);
  const { data: validToken, error: authErr } = await supabase.rpc("tibiawiki_verify_token", {
    p_token_sha256: tokenHash,
  });
  if (authErr || !validToken) {
    return jsonResponse(401, { error: "Unauthorized." });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed." });
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonResponse(400, { error: "The JSON body must be an object." });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse(400, { error: "Invalid JSON body." });
  }

  if (route === "/v1/quest") {
    const name = String(body.name ?? body.quest ?? body.query ?? "");
    const { data, error } = await supabase.rpc("tibiawiki_get_quest", { p_name: name });
    if (error) return jsonResponse(400, { error: error.message });
    return jsonResponse(200, data);
  }

  if (route === "/v1/creature") {
    const name = String(body.name ?? body.creature ?? body.query ?? "");
    const { data, error } = await supabase.rpc("tibiawiki_get_creature", { p_name: name });
    if (error) return jsonResponse(400, { error: error.message });
    return jsonResponse(200, data);
  }

  if (route === "/v1/item") {
    const name = String(body.name ?? body.item ?? body.query ?? "");
    const { data, error } = await supabase.rpc("tibiawiki_get_item", { p_name: name });
    if (error) return jsonResponse(400, { error: error.message });
    return jsonResponse(200, data);
  }

  if (route === "/v1/query") {
    const query = typeof body.query === "string" ? body.query : "";
    const { data, error } = await supabase.rpc("tibiawiki_exec_select", { p_query: query });
    if (error) return jsonResponse(400, { error: error.message });
    return jsonResponse(200, data);
  }

  return jsonResponse(404, { error: "Not found." });
});
