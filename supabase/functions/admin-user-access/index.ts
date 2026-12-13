import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2.89.0"

const allowedOrigins = new Set([
  "https://linguanest-beige.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
])

function responseHeaders(origin: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Content-Type": "application/json",
    "Vary": "Origin",
  }
  if (origin && allowedOrigins.has(origin)) headers["Access-Control-Allow-Origin"] = origin
  return headers
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  origin: string | null,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders(origin),
  })
}

function getSecretKey(): string | null {
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS")
  if (secretKeysRaw) {
    try {
      const secretKeys = JSON.parse(secretKeysRaw) as Record<string, string>
      if (secretKeys.default) return secretKeys.default
    } catch {
      // Fall back to the legacy server-only key when the new key map is unavailable.
    }
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? null
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin")

  if (origin && !allowedOrigins.has(origin)) {
    return jsonResponse({ error: "Origin is not allowed." }, 403, null)
  }

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: responseHeaders(origin) })
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405, origin)
  }

  const authorization = request.headers.get("authorization") ?? ""
  const token = authorization.replace(/^Bearer\s+/i, "").trim()
  if (!token) return jsonResponse({ error: "Authentication required." }, 401, origin)

  const supabaseUrl = Deno.env.get("SUPABASE_URL")
  const secretKey = getSecretKey()
  if (!supabaseUrl || !secretKey) {
    return jsonResponse({ error: "Account management is not configured." }, 503, origin)
  }

  const admin = createClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  try {
    const { data: actorResult, error: actorError } = await admin.auth.getUser(token)
    const actor = actorResult.user
    if (actorError || !actor) return jsonResponse({ error: "Your session is invalid or expired." }, 401, origin)

    const { data: actorRole, error: actorRoleError } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", actor.id)
      .maybeSingle()

    if (actorRoleError) return jsonResponse({ error: "Could not verify administrator access." }, 500, origin)
    if (actorRole?.role !== "admin") return jsonResponse({ error: "Administrator access required." }, 403, origin)

    let body: { action?: unknown; user_id?: unknown }
    try {
      body = await request.json()
    } catch {
      return jsonResponse({ error: "Request body must be valid JSON." }, 400, origin)
    }

    if (body.action === "list") {
      const { data: roleRows, error: rolesError } = await admin
        .from("user_roles")
        .select("user_id,role")

      if (rolesError) return jsonResponse({ error: "Could not load account roles." }, 500, origin)

      const rolesByUser = new Map((roleRows ?? []).map((row) => [row.user_id, row.role]))
      const statuses: { user_id: string; is_suspended: boolean; banned_until: string | null }[] = []
      let page = 1

      while (page <= 20) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
        if (error) return jsonResponse({ error: "Could not load account status." }, 502, origin)

        for (const user of data.users) {
          if (!rolesByUser.has(user.id)) continue
          const bannedUntil = user.banned_until ?? null
          const isSuspended = Boolean(bannedUntil && Date.parse(bannedUntil) > Date.now())
          statuses.push({ user_id: user.id, is_suspended: isSuspended, banned_until: bannedUntil })
        }

        if (data.users.length < 1000) break
        page += 1
      }

      if (page > 20) return jsonResponse({ error: "Account list exceeds the supported page limit." }, 503, origin)
      return jsonResponse({ users: statuses }, 200, origin)
    }

    if (body.action !== "suspend" && body.action !== "restore") {
      return jsonResponse({ error: "Unsupported account action." }, 400, origin)
    }

    const targetUserId = typeof body.user_id === "string" ? body.user_id : ""
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(targetUserId)) {
      return jsonResponse({ error: "A valid learner account ID is required." }, 400, origin)
    }
    if (targetUserId === actor.id) return jsonResponse({ error: "You cannot suspend your own account." }, 400, origin)

    const { data: targetRole, error: targetRoleError } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", targetUserId)
      .maybeSingle()

    if (targetRoleError) return jsonResponse({ error: "Could not verify the target account role." }, 500, origin)
    if (!targetRole) return jsonResponse({ error: "Account not found." }, 404, origin)
    if (targetRole.role !== "learner") {
      return jsonResponse({ error: "Administrator accounts cannot be suspended from this workspace." }, 403, origin)
    }

    const { data: targetResult, error: targetError } = await admin.auth.admin.getUserById(targetUserId)
    if (targetError || !targetResult.user) return jsonResponse({ error: "Account not found." }, 404, origin)

    const { data: updatedResult, error: updateError } = await admin.auth.admin.updateUserById(
      targetUserId,
      { ban_duration: body.action === "suspend" ? "876000h" : "none" },
    )

    if (updateError || !updatedResult.user) {
      return jsonResponse({ error: "Supabase Auth could not update this account." }, 502, origin)
    }

    const bannedUntil = updatedResult.user.banned_until ?? null
    return jsonResponse({
      user_id: targetUserId,
      is_suspended: Boolean(bannedUntil && Date.parse(bannedUntil) > Date.now()),
      banned_until: bannedUntil,
    }, 200, origin)
  } catch {
    return jsonResponse({ error: "Account management request failed." }, 500, origin)
  }
})
