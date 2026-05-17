import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { runIngestion } from "@/ingestion";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const secret = process.env.INGEST_SECRET;

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const dateStr = (body as Record<string, string>).date;
    const hallIds = (body as Record<string, string[]>).hallIds;

    const date = dateStr ? new Date(dateStr + "T12:00:00") : new Date();

    const supabase = createServiceClient();
    const results = await runIngestion(supabase, date, hallIds);

    const totalFound = results.reduce((s, r) => s + r.itemsFound, 0);
    const totalUpserted = results.reduce((s, r) => s + r.itemsUpserted, 0);
    const totalErrors = results.reduce((s, r) => s + r.errors.length, 0);

    return NextResponse.json({
      date: date.toLocaleDateString("en-CA"),
      summary: {
        halls: results.length,
        totalFound,
        totalUpserted,
        totalErrors,
      },
      results,
    });
  } catch (err) {
    console.error("[ingest] POST error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const secret = process.env.INGEST_SECRET;
  const cronSecret = request.headers.get("x-vercel-cron-secret");

  if ((!secret || authHeader !== `Bearer ${secret}`) && !cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createServiceClient();
    const results = await runIngestion(supabase, new Date());

    const totalFound = results.reduce((s, r) => s + r.itemsFound, 0);
    const totalUpserted = results.reduce((s, r) => s + r.itemsUpserted, 0);

    return NextResponse.json({
      date: new Date().toLocaleDateString("en-CA"),
      summary: {
        halls: results.length,
        totalFound,
        totalUpserted,
        totalErrors: results.reduce((s, r) => s + r.errors.length, 0),
      },
      results,
    });
  } catch (err) {
    console.error("[ingest] GET error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}
