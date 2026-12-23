export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

export function isSupportedAuthMethod(method: string): boolean {
  return method === "POST";
}

export function preflightResponse(method: string): Response | null {
  if (method !== "OPTIONS") return null;
  return new Response("ok", { status: 200, headers: corsHeaders });
}

export function clientIp(request: Request): string {
  // Supabase Edge Functions run behind Cloudflare. Prefer Cloudflare's edge IP,
  // then the platform's real-IP header. If only X-Forwarded-For is present,
  // use its final (proxy-appended) address rather than the client-controlled first value.
  const cloudflareIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cloudflareIp) return cloudflareIp;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers.get("x-forwarded-for");
  const forwardedAddresses = forwarded?.split(",").map((address) => address.trim()).filter(Boolean);
  return forwardedAddresses?.at(-1) ?? "unknown";
}
