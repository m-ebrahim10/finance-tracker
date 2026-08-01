import { NextResponse } from "next/server";
import { getAnalyticsForMonth, resolveDefaultMonth } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const month = await resolveDefaultMonth(searchParams.get("month") || undefined);
    const data = await getAnalyticsForMonth(month);
    return NextResponse.json(data);
  } catch (error) {
    console.error("analytics error", error);
    return NextResponse.json(
      { error: error.message || "Failed to load analytics." },
      { status: 500 }
    );
  }
}
