import { NextRequest, NextResponse } from "next/server";
import { DEMO_USER_ID } from "@/lib/constants";

export async function GET(request: NextRequest) {
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const supabase = await createServerSupabaseClient();
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");

    let query = supabase
      .from("meal_logs")
      .select(`
        id,
        date,
        meal_log_items (
          id,
          menu_item_id,
          meal_period,
          item_name,
          serving_label,
          serving_qty,
          calories,
          protein_g,
          carbs_g,
          fat_g,
          source_type,
          logged_at
        )
      `)
      .eq("user_id", DEMO_USER_ID)
      .order("date", { ascending: false });

    if (date) {
      query = query.eq("date", date);
    } else {
      query = query.limit(7);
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

export async function POST(request: NextRequest) {
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const supabase = await createServerSupabaseClient();

    const body = await request.json();
    const { date, items } = body;

    if (!date || !items?.length) {
      return NextResponse.json({ error: "date and items are required" }, { status: 400 });
    }

    let { data: log } = await supabase
      .from("meal_logs")
      .select("id")
      .eq("user_id", DEMO_USER_ID)
      .eq("date", date)
      .single();

    if (!log) {
      const { data: newLog, error: logError } = await supabase
        .from("meal_logs")
        .insert({ user_id: DEMO_USER_ID, date })
        .select("id")
        .single();

      if (logError) {
        return NextResponse.json({ error: logError.message }, { status: 500 });
      }
      log = newLog;
    }

    const { data: inserted, error: itemError } = await supabase
      .from("meal_log_items")
      .insert(
        items.map((item: Record<string, unknown>) => ({
          meal_log_id: log!.id,
          menu_item_id: item.menuItemId ?? null,
          meal_period: item.mealPeriod,
          item_name: item.itemName,
          serving_label: item.servingLabel,
          serving_qty: item.servingQty,
          calories: item.calories,
          protein_g: item.proteinG,
          carbs_g: item.carbsG,
          fat_g: item.fatG,
          source_type: item.sourceType ?? "unavailable",
        }))
      )
      .select();

    if (itemError) {
      return NextResponse.json({ error: itemError.message }, { status: 500 });
    }

    return NextResponse.json(inserted, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const supabase = await createServerSupabaseClient();
    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get("itemId");

    if (!itemId) {
      return NextResponse.json({ error: "itemId is required" }, { status: 400 });
    }

    const { error } = await supabase.from("meal_log_items").delete().eq("id", itemId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Server error" },
      { status: 500 }
    );
  }
}
