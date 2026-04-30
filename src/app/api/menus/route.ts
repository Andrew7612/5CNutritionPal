import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const supabase = await createServerSupabaseClient();

    const { searchParams } = new URL(request.url);
    const hallId = searchParams.get("hallId");
    const date = searchParams.get("date");
    const mealPeriod = searchParams.get("mealPeriod");

    if (!hallId || !date) {
      return NextResponse.json({ error: "hallId and date are required" }, { status: 400 });
    }

    let query = supabase
      .from("menu_instances")
      .select(`
        id,
        meal_period,
        menu_items (
          id,
          name,
          description,
          station,
          dietary_flags,
          nutrition_facts (
            serving_label,
            calories,
            protein_g,
            carbs_g,
            fat_g,
            source_type,
            source_url
          )
        )
      `)
      .eq("dining_hall_id", hallId)
      .eq("date", date);

    if (mealPeriod) {
      query = query.eq("meal_period", mealPeriod);
    }

    const { data, error } = await query;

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
