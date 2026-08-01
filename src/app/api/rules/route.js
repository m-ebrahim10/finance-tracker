import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  const rules = await prisma.categoryRule.findMany({
    include: { category: true },
    orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(rules);
}

export async function POST(request) {
  const body = await request.json();
  const { pattern, categoryId, matchType = "contains", priority = 0 } = body;

  if (!pattern?.trim() || !categoryId) {
    return NextResponse.json(
      { error: "pattern and categoryId are required." },
      { status: 400 }
    );
  }

  if (matchType === "regex") {
    try {
      // Validate regex before saving
      // eslint-disable-next-line no-new
      new RegExp(pattern);
    } catch {
      return NextResponse.json({ error: "Invalid regular expression." }, { status: 400 });
    }
  }

  const rule = await prisma.categoryRule.create({
    data: {
      pattern: pattern.trim(),
      categoryId,
      matchType: matchType === "regex" ? "regex" : "contains",
      priority: Number(priority) || 0,
    },
    include: { category: true },
  });

  return NextResponse.json(rule, { status: 201 });
}
