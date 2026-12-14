import { getSession } from "@/lib/auth";
import { NextResponse } from "next/server";
import { isSupabaseEnabled, supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = getSession();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const checks: any = {
    timestamp: new Date().toISOString(),
    supabase_enabled: isSupabaseEnabled(),
    env: {
      has_url: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      has_anon_key: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      has_service_key: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      url: process.env.NEXT_PUBLIC_SUPABASE_URL ? process.env.NEXT_PUBLIC_SUPABASE_URL.slice(0, 30) + "..." : null,
    },
  };

  if (!isSupabaseEnabled()) {
    return NextResponse.json({
      ...checks,
      status: "ok",
      mode: "sqlite",
      message: "Using local SQLite (data/vexim.db). To use Supabase, configure 3 environment variables.",
    });
  }

  try {
    const sb = supabaseAdmin();

    // Test staff_users table
    const { count: userCount, error: userError } = await sb
      .from("staff_users")
      .select("id", { count: "exact", head: true });

    if (userError) {
      checks.staff_users = { error: userError, exists: false };
      if (userError.code === "PGRST205") {
        return NextResponse.json(
          {
            ...checks,
            status: "error",
            code: "PGRST205",
            message: "Table staff_users does not exist in Supabase",
            solution: "Go to Supabase Dashboard > SQL Editor > run the entire supabase/schema.sql file, then run: NOTIFY pgrst, 'reload schema';",
            error: userError,
          },
          { status: 500 }
        );
      }
      throw userError;
    }

    checks.staff_users = { exists: true, count: userCount };

    // Test certificates table
    const { count: certCount, error: certError } = await sb
      .from("certificates")
      .select("id", { count: "exact", head: true });

    if (certError) {
      checks.certificates = { error: certError, exists: false };
      if (certError.code === "PGRST205") {
        return NextResponse.json(
          {
            ...checks,
            status: "error",
            code: "PGRST205",
            message: "Table certificates does not exist in Supabase",
            solution: "Go to Supabase Dashboard > SQL Editor > run the entire supabase/schema.sql file, then run: NOTIFY pgrst, 'reload schema';",
            error: certError,
          },
          { status: 500 }
        );
      }
      throw certError;
    }

    checks.certificates = { exists: true, count: certCount };

    return NextResponse.json({
      ...checks,
      status: "ok",
      mode: "supabase",
      message: "Supabase connected successfully, tables exist.",
    });
  } catch (e: any) {
    console.error("[Health Check Error]", e);
    return NextResponse.json(
      {
        ...checks,
        status: "error",
        message: e?.message || "Supabase check error",
        error: e,
        solution:
          "Check: 1) Did you run supabase/schema.sql? 2) Are Supabase env vars correct? 3) Run NOTIFY pgrst, 'reload schema'; in SQL Editor",
      },
      { status: 500 }
    );
  }
}
