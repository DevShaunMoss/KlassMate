import { withSupabase } from "npm:@supabase/server@1";
import { clientIp, corsHeaders, isSupportedAuthMethod, preflightResponse } from "./request-logic.ts";
const genericAuthFailure = () => new Response(JSON.stringify({ error: "Sign-in failed." }), { status: 401, headers: corsHeaders });
async function hmac(secret: string, value: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return Array.from(new Uint8Array(signed), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
function validUsername(value: unknown): value is string {
  return typeof value === "string" && /^[a-z][a-z0-9_]{2,23}$/.test(value.trim().toLowerCase());
}
function phoneFromResult(value: unknown): string | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const first: unknown = value[0];
  if (typeof first !== "object" || first === null || !("phone" in first)) return null;
  const phone: unknown = (first as { phone: unknown }).phone;
  return typeof phone === "string" ? phone : null;
}

const loginHandler = withSupabase({ auth: "publishable" }, async (request, context) => {
  if (!isSupportedAuthMethod(request.method)) return new Response(JSON.stringify({ error: "Method not allowed." }), { status: 405, headers: corsHeaders });
  const rateSecret = Deno.env.get("USERNAME_LOGIN_RATE_LIMIT_SECRET");
  if (!rateSecret || rateSecret.length < 32) {
    return new Response(JSON.stringify({ error: "Sign-in is temporarily unavailable." }), { status: 503, headers: corsHeaders });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 8192) return genericAuthFailure();
  let body: unknown;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 8192) return genericAuthFailure();
    body = JSON.parse(rawBody) as unknown;
  } catch {
    return genericAuthFailure();
  }
  if (typeof body !== "object" || body === null) return genericAuthFailure();
  const record = body as Record<string, unknown>;
  const username = typeof record.username === "string" ? record.username.trim().toLowerCase() : "";
  const password = typeof record.password === "string" ? record.password : "";
  if (!validUsername(username) || password.length < 1 || password.length > 1024) return genericAuthFailure();

  const ip = clientIp(request);
  try {
    const usernameHash = await hmac(rateSecret, "username:" + username);
    const ipHash = await hmac(rateSecret, "ip:" + ip);
    const { data: rateResult, error: rateError } = await context.supabaseAdmin.rpc("consume_username_login_attempt", {
      p_username_key: usernameHash,
      p_ip_key: ipHash,
    });
    const allowed: unknown = rateResult;
    if (rateError) {
      return new Response(JSON.stringify({ error: "Sign-in is temporarily unavailable." }), { status: 503, headers: corsHeaders });
    }
    if (allowed !== true) {
      return new Response(JSON.stringify({ error: "Too many sign-in attempts. Please try again later." }), { status: 429, headers: corsHeaders });
    }

    const { data: phoneResult, error: lookupError } = await context.supabaseAdmin.rpc("lookup_learner_phone", { p_username: username });
    if (lookupError) {
      return new Response(JSON.stringify({ error: "Sign-in is temporarily unavailable." }), { status: 503, headers: corsHeaders });
    }
    const phone = phoneFromResult(phoneResult);
    const loginPhone = phone ?? "+260000000000";
    const { data, error } = await context.supabase.auth.signInWithPassword({ phone: loginPhone, password });
    if (error || !phone || !data.session) return genericAuthFailure();
    return new Response(JSON.stringify({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    }), { status: 200, headers: corsHeaders });
  } catch {
    return new Response(JSON.stringify({ error: "Sign-in is temporarily unavailable." }), { status: 503, headers: corsHeaders });
  }
});

const handler = loginHandler;
Deno.serve((request) => {
  // Handle preflight before Supabase auth middleware requires a publishable key.
  const preflight = preflightResponse(request.method);
  if (preflight) return preflight;
  return handler(request);
});
