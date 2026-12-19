// Creates staff/admin accounts for the Super Admin. Sets the role in
// protected app_metadata (users cannot self-assign it) and mirrors it into
// user_roles for live authorization queries.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const ALLOWED = new Set([
  "pg_verification_executive", "coliving_executive", "corporate_booking_executive",
  "hotel_partner_manager", "customer_support_executive", "finance_executive",
  "pg_admin", "coliving_admin", "corporate_admin", "super_admin",
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    // Verify the caller is a super_admin using their own JWT
    const token = authHeader.replace("Bearer ", "");
    const { data: { user: caller } } = await admin.auth.getUser(token);
    if (!caller || caller.app_metadata?.role !== "super_admin") {
      return new Response(JSON.stringify({ error: "Only the Super Admin can create staff accounts." }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { email, full_name: fullName, role } = await req.json();
    if (!email || !ALLOWED.has(role)) {
      return new Response(JSON.stringify({ error: "A valid email and staff role are required." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const tempPassword = "StayNest!2026x";
    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName || email, signup_role: role },
      app_metadata: { role },
    });
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const user = created.user ?? created;

    await admin.from("user_roles").upsert({ user_id: user.id, role }, { onConflict: "user_id" });

    return new Response(JSON.stringify({ ok: true, user_id: user.id }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
