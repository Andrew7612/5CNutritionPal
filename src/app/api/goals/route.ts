import { NextRequest, NextResponse } from "next/server";
import { DEMO_USER_ID } from "@/lib/constants";

export async function GET() {
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
      .from("user_goals")
      .select("*")
      .eq("user_id", DEMO_USER_ID)
      .order("effective_from", { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== "PGRST116") {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const supabase = await createServerSupabaseClient();

    const body = await request.json();
    const today = new Date().toLocaleDateString("en-CA");

    const { data, error } = await supabase
      .from("user_goals")
      .upsert(
        {
          user_id: DEMO_USER_ID,
          calorie_target: body.calorieTarget ?? null,
          protein_g_target: body.proteinGTarget ?? null,
          carbs_g_target: body.carbsGTarget ?? null,
          fat_g_target: body.fatGTarget ?? null,
          effective_from: today,
        },
        { onConflict: "user_id,effective_from" }
      )
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 }
    );
  }
}
